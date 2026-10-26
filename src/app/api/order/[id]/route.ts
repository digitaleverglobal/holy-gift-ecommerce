import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import mongoose from "mongoose";
import { getOrderConfirmationSettings } from "@/features/admin/order-confirmation/schema/orderConfirmationSettings.schema";
import {
  authorizeOrderCustomer,
  maskPhone,
  ORDER_ACCESS_COOKIE,
} from "@/features/admin/order-confirmation/lib/orderConfirmation";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectToDatabase();

    const orderId = (await params).id;

    if (!orderId) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Order ID is required" },
        },
        { status: 400 },
      );
    }

    // Validate if the ID is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Invalid order ID" },
        },
        { status: 400 },
      );
    }

    // Find the order with populated product details
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection not established");
    }

    const order = await db
      .collection("orders")
      .aggregate([
        {
          $match: {
            _id: new mongoose.Types.ObjectId(orderId),
          },
        },
        {
          $lookup: {
            from: "customers",
            localField: "customer",
            foreignField: "_id",
            as: "customer_details",
          },
        },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "order_id",
            as: "items",
          },
        },
        {
          $lookup: {
            from: "productvariants",
            localField: "items.product_variant_id",
            foreignField: "_id",
            as: "variant_details",
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "variant_details.product_id",
            foreignField: "_id",
            as: "product_details",
          },
        },
        {
          $lookup: {
            from: "variantattributes",
            localField: "variant_details._id",
            foreignField: "variant_id",
            as: "variant_attribute_details",
          },
        },
        {
          $lookup: {
            from: "attributeitems",
            localField: "variant_attribute_details.attribute_item_id",
            foreignField: "_id",
            as: "attribute_item_details",
          },
        },
        {
          $addFields: {
            items: {
              $map: {
                input: "$items",
                as: "item",
                in: {
                  $mergeObjects: [
                    "$$item",
                    {
                      product_variant_id: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$variant_details",
                              cond: {
                                $eq: [
                                  "$$this._id",
                                  "$$item.product_variant_id",
                                ],
                              },
                            },
                          },
                          0,
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        },
        {
          $addFields: {
            items: {
              $map: {
                input: "$items",
                as: "item",
                in: {
                  $mergeObjects: [
                    "$$item",
                    {
                      product_variant_id: {
                        $mergeObjects: [
                          "$$item.product_variant_id",
                          {
                            product_id: {
                              $arrayElemAt: [
                                {
                                  $filter: {
                                    input: "$product_details",
                                    cond: {
                                      $eq: [
                                        "$$this._id",
                                        "$$item.product_variant_id.product_id",
                                      ],
                                    },
                                  },
                                },
                                0,
                              ],
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        },
        {
          // Per-item attribute names (e.g. M / XL / Red) so the customer
          // sees which variant they ordered instead of a bare SKU
          $addFields: {
            items: {
              $map: {
                input: "$items",
                as: "item",
                in: {
                  $mergeObjects: [
                    "$$item",
                    {
                      variant_attribute_names: {
                        $map: {
                          input: {
                            $filter: {
                              input: "$variant_attribute_details",
                              cond: {
                                $eq: [
                                  "$$this.variant_id",
                                  "$$item.product_variant_id._id",
                                ],
                              },
                            },
                          },
                          as: "va",
                          in: {
                            $let: {
                              vars: {
                                attrItem: {
                                  $arrayElemAt: [
                                    {
                                      $filter: {
                                        input: "$attribute_item_details",
                                        cond: {
                                          $eq: [
                                            "$$this._id",
                                            "$$va.attribute_item_id",
                                          ],
                                        },
                                      },
                                    },
                                    0,
                                  ],
                                },
                              },
                              in: "$$attrItem.item_name",
                            },
                          },
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
        },
        {
          $project: {
            variant_details: 0,
            product_details: 0,
            variant_attribute_details: 0,
            attribute_item_details: 0,
            // Keep all other fields including earned_offers
          },
        },
      ])
      .toArray();

    if (!order || order.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Order not found" },
        },
        { status: 404 },
      );
    }

    const orderData = order[0];
    const customerData = orderData.customer_details?.[0];
    const confirmationSettings = await getOrderConfirmationSettings();
    const ownsOrder = await authorizeOrderCustomer(
      { _id: orderData._id, customer: orderData.customer },
      request.cookies.get(ORDER_ACCESS_COOKIE)?.value,
    );

    // Use the actual shipping_charge stored in the order (already calculated with offers/discounts)
    // Fall back to database lookup only if shipping_charge is not set (for old orders)
    let actualShippingCharge = orderData.shipping_charge;
    if (actualShippingCharge === undefined || actualShippingCharge === null) {
      // For old orders without shipping_charge, fetch from delivery charges
      try {
        const deliveryCharges = await db
          .collection("deliverycharges")
          .find({
            location: orderData.delivery_location,
            status: "active",
          })
          .toArray();

        if (deliveryCharges.length > 0) {
          actualShippingCharge = deliveryCharges[0].amount;
        } else {
          // Default fallback
          actualShippingCharge =
            orderData.delivery_location === "inside_dhaka" ? 60 : 120;
        }
      } catch (err) {
        console.log("Could not fetch delivery charges, using default:", err);
        actualShippingCharge =
          orderData.delivery_location === "inside_dhaka" ? 60 : 120;
      }
    }

    // Add calculated fields and customer data
    const responseData = {
      ...orderData,
      name: customerData?.name || "N/A",
      phone: customerData?.phone?.replace("+88", "") || "N/A",
      address: orderData.shipping_address,
      district: orderData.district || "",
      thana: orderData.thana || "",
      invoice_id:
        orderData.invoice_id || orderData.reference_no || orderData._id,
      delivery_charge: actualShippingCharge,
      // Use grand_total from order if available, otherwise calculate
      total: orderData.grand_total ?? orderData.subtotal + actualShippingCharge,
      // Include discount breakdown fields (default to 0 if not present for old orders)
      original_subtotal: orderData.original_subtotal || orderData.subtotal,
      offer_discount_amount: orderData.offer_discount_amount || 0,
      customer_details: undefined,
      confirmation: {
        enabled: Boolean(confirmationSettings.enabled),
        eligible: Boolean(
          confirmationSettings.enabled &&
            ownsOrder &&
            orderData.order_status === "pending",
        ),
        maskedPhone:
          ownsOrder && customerData?.phone
            ? maskPhone(customerData.phone)
            : undefined,
        successPageLanguage:
          confirmationSettings.success_page_language === "en" ? "en" : "bn",
      },
    };

    return NextResponse.json({
      success: true,
      data: responseData,
    });
  } catch (error: any) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      {
        success: false,
        error: { message: "Internal server error" },
      },
      { status: 500 },
    );
  }
}
