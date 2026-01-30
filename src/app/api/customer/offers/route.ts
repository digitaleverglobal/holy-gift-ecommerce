import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { handleApiError, createSuccessResponse } from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";

/**
 * GET /api/customer/offers
 * Fetch valid offers for a customer by phone number
 * Query params:
 * - phone: customer phone number (required)
 * - product_id: filter offers applicable to this product (optional)
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const phone = searchParams.get("phone");
    const productId = searchParams.get("product_id");

    if (!phone) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Phone number is required"
      );
    }

    // Normalize phone number
    const normalizedPhone = phone.startsWith("+")
      ? phone
      : `+88${phone.replace(/^88/, "")}`;

    console.log("🔍 Fetching offers for phone:", normalizedPhone, "productId:", productId);

    // Find customer by phone
    const customer = await CustomerModel.findOne({ phone: normalizedPhone });

    if (!customer || !customer.offers || customer.offers.length === 0) {
      console.log("❌ No customer found or no offers");
      return createSuccessResponse({
        offers: [],
        message: "No offers found for this customer",
      });
    }

    console.log("✅ Customer found with offers:", customer.offers.length);

    const now = new Date();

    // Filter valid offers
    const validOffers = customer.offers.filter((offer: any) => {
      // If no expiry date, it's a session-based offer (considered valid)
      if (!offer.expires_at) {
        return true;
      }
      // Check if offer hasn't expired
      return offer.expires_at > now;
    });

    console.log("📋 Valid offers after expiry check:", validOffers.length);

    if (validOffers.length === 0) {
      console.log("❌ No valid offers (all expired)");
      return createSuccessResponse({
        offers: [],
        message: "No valid offers available",
      });
    }

    // Fetch product details for all offers
    const offersWithProducts = await Promise.all(
      validOffers.map(async (offer: any) => {
        // Filter by product_id if provided
        const applicableProductIds = productId
          ? offer.products.filter((id: any) => {
              const idStr = id.toString();
              console.log("  Comparing product ID:", idStr, "with productId:", productId);
              return idStr === productId;
            })
          : offer.products;

        console.log("  Offer:", offer.title, "Applicable products:", applicableProductIds.length);

        if (applicableProductIds.length === 0) {
          return null;
        }

        // Fetch product details
        const products = await ProductModel.find({
          _id: { $in: applicableProductIds },
          status: "active",
        })
          .select("_id title slug images regular_price special_price")
          .lean();

        return {
          title: offer.title,
          description: offer.description,
          offer_type: offer.offer_type,
          value: offer.value,
          validity: offer.validity,
          expires_at: offer.expires_at,
          products: products,
          source_product_id: offer.source_product_id,
        };
      })
    );

    // Filter out null results
    const finalOffers = offersWithProducts.filter((offer) => offer !== null);

    console.log("✅ Final offers to return:", finalOffers.length);

    return createSuccessResponse({
      offers: finalOffers,
      message: `Found ${finalOffers.length} valid offer(s)`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/customer/offers
 * Remove specific offers from a customer (for session-based offers or after use)
 * Body:
 * - phone: customer phone number (required)
 * - offerIds: array of source_product_id values to remove (required)
 * - removeSessionBased: if true, remove all session-based offers (validity not set)
 */
export async function DELETE(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { phone, offerIds, removeSessionBased } = body;

    if (!phone) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Phone number is required"
      );
    }

    // Normalize phone number
    const normalizedPhone = phone.startsWith("+")
      ? phone
      : `+88${phone.replace(/^88/, "")}`;

    console.log("🗑️ Removing offers for phone:", normalizedPhone, { offerIds, removeSessionBased });

    // Find customer by phone
    const customer = await CustomerModel.findOne({ phone: normalizedPhone });

    if (!customer) {
      return createSuccessResponse({
        message: "Customer not found",
      });
    }

    let offersToRemove: any[] = [];

    if (removeSessionBased) {
      // Remove all session-based offers (no validity)
      offersToRemove = customer.offers.filter((offer: any) => !offer.validity);
    } else if (offerIds && Array.isArray(offerIds)) {
      // Remove specific offers by source_product_id
      offersToRemove = customer.offers.filter((offer: any) =>
        offerIds.includes(offer.source_product_id?.toString())
      );
    }

    if (offersToRemove.length === 0) {
      return createSuccessResponse({
        message: "No offers to remove",
      });
    }

    // Remove the offers
    customer.offers = customer.offers.filter((offer: any) => {
      if (removeSessionBased) {
        // Keep only offers with validity
        return offer.validity;
      } else {
        // Keep offers not in the remove list
        return !offerIds.includes(offer.source_product_id?.toString());
      }
    });

    await customer.save();

    console.log("✅ Removed offers:", offersToRemove.length);

    return createSuccessResponse({
      message: `Removed ${offersToRemove.length} offer(s)`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/customer/offers
 * Remove offers from customer (for navigator.sendBeacon compatibility)
 * sendBeacon only supports POST requests
 * Body:
 * - phone: customer phone number (required)
 * - offerIds: array of source_product_id values to remove (required)
 * - removeSessionBased: if true, remove all session-based offers (validity not set)
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { phone, offerIds, removeSessionBased } = body;

    if (!phone) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Phone number is required"
      );
    }

    // Normalize phone number
    const normalizedPhone = phone.startsWith("+")
      ? phone
      : `+88${phone.replace(/^88/, "")}`;

    console.log("🗑️ [POST] Removing offers for phone:", normalizedPhone, { offerIds, removeSessionBased });

    // Find customer by phone
    const customer = await CustomerModel.findOne({ phone: normalizedPhone });

    if (!customer) {
      return createSuccessResponse({
        message: "Customer not found",
      });
    }

    let offersToRemove: any[] = [];

    if (removeSessionBased) {
      // Remove all session-based offers (no validity)
      offersToRemove = customer.offers.filter((offer: any) => !offer.validity);
    } else if (offerIds && Array.isArray(offerIds)) {
      // Remove specific offers by source_product_id
      offersToRemove = customer.offers.filter((offer: any) =>
        offerIds.includes(offer.source_product_id?.toString())
      );
    }

    if (offersToRemove.length === 0) {
      return createSuccessResponse({
        message: "No offers to remove",
      });
    }

    // Remove the offers
    customer.offers = customer.offers.filter((offer: any) => {
      if (removeSessionBased) {
        // Keep only offers with validity
        return offer.validity;
      } else {
        // Keep offers not in the remove list
        return !offerIds.includes(offer.source_product_id?.toString());
      }
    });

    await customer.save();

    console.log("✅ [POST] Removed offers:", offersToRemove.length);

    return createSuccessResponse({
      message: `Removed ${offersToRemove.length} offer(s)`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
