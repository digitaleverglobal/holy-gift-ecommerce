import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import mongoose from "mongoose";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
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
        { status: 400 }
      );
    }

    // Validate if the ID is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Invalid order ID" },
        },
        { status: 400 }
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
          $project: {
            variant_details: 0,
            product_details: 0,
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
        { status: 404 }
      );
    }

    const orderData = order[0];
    const customerData = orderData.customer_details?.[0];

    // Calculate delivery charge based on location
    let deliveryCharge = 0;
    if (orderData.delivery_location === "inside_dhaka") {
      deliveryCharge = 60; // Default inside Dhaka charge
    } else if (orderData.delivery_location === "outside_dhaka") {
      deliveryCharge = 120; // Default outside Dhaka charge
    }

    // You might want to fetch actual delivery charges from your delivery charges collection
    try {
      if (db) {
        const deliveryCharges = await db
          .collection("deliverycharges")
          .find({
            location: orderData.delivery_location,
            status: "active",
          })
          .toArray();

        if (deliveryCharges.length > 0) {
          deliveryCharge = deliveryCharges[0].amount;
        }
      }
    } catch (err) {
      console.log("Could not fetch delivery charges, using default:", err);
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
      delivery_charge: deliveryCharge,
      total: orderData.subtotal + deliveryCharge,
      // Include discount breakdown fields (default to 0 if not present for old orders)
      original_subtotal: orderData.original_subtotal || orderData.subtotal,
      offer_discount_amount: orderData.offer_discount_amount || 0,
      customer_details: undefined,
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
      { status: 500 }
    );
  }
}
