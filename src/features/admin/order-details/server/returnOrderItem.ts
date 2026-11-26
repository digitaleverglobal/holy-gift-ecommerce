"use server";

import { connectToDatabase } from "@/database/db";
import { OrderItemModel, OrderModel } from "@/database/models";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";

interface ReturnOrderItemParams {
  orderId: string;
  orderItemId: string;
  returnQuantity: number;
  returnReason: string;
}

interface ReturnOrderItemResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    originalItem: any;
    returnedItem: any;
  };
}

export const returnOrderItem = async ({
  orderId,
  orderItemId,
  returnQuantity,
  returnReason,
}: ReturnOrderItemParams): Promise<ReturnOrderItemResponse> => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.PRODUCT_RETURN]);
    if (missing.length > 0) {
      return { success: false, error: permissionDeniedMessage(missing) };
    }

    await connectToDatabase();

    // 🔹 VALIDATE INPUT
    if (!orderId || !orderItemId) {
      return {
        success: false,
        error: "Order ID and Order Item ID are required",
      };
    }

    if (!returnQuantity || returnQuantity <= 0) {
      return {
        success: false,
        error: "Return quantity must be greater than 0",
      };
    }

    if (!returnReason || returnReason.trim().length === 0) {
      return { success: false, error: "Return reason is required" };
    }

    if (returnReason.length > 500) {
      return {
        success: false,
        error: "Return reason cannot exceed 500 characters",
      };
    }

    // 🔹 VERIFY ORDER EXISTS
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    // 🔹 FIND ORDER ITEM
    const orderItem = await OrderItemModel.findOne({
      _id: orderItemId,
      order_id: orderId,
    }).populate("product_variant_id");

    if (!orderItem) {
      return { success: false, error: "Order item not found" };
    }

    // 🔹 VALIDATE RETURN QUANTITY
    const availableQuantity =
      orderItem.quantity - (orderItem.return_quantity || 0);
    if (returnQuantity > availableQuantity) {
      return {
        success: false,
        error: `Cannot return ${returnQuantity} items. Available quantity: ${availableQuantity}`,
      };
    }

    // 🔹 UPDATE ORDER ITEM WITH RETURN INFO
    const updatedOrderItem = await OrderItemModel.findByIdAndUpdate(
      orderItemId,
      {
        $inc: { return_quantity: returnQuantity },
        $set: {
          return_status:
            returnQuantity === orderItem.quantity ? "completed" : "requested",
          return_reason: returnReason,
          return_date: new Date(),
        },
      },
      { new: true }
    ).populate("product_variant_id");

    if (!updatedOrderItem) {
      return { success: false, error: "Failed to update order item" };
    }

    // 🔹 CALCULATE RETURN AMOUNT
    const returnAmount = returnQuantity * orderItem.unit_price;
    const returnDiscountAmount =
      (orderItem.discount_amount || 0) * (returnQuantity / orderItem.quantity);

    // 🔹 RESTORE STOCK IF ORDER IS IN_COURIER
    // When order is in_courier, stock was already reduced, so we need to restore it on return
    if (order.order_status === "in_courier") {
      const productVariant = await ProductVariantModel.findById(
        orderItem.product_variant_id
      );

      if (productVariant) {
        const product = await ProductModel.findById(productVariant.product_id);

        if (product) {
          // Check if this is a combo product
          if (product.type === "combo") {
            // Find all products/variants that are part of this combo
            const comboItems = await ProductComboModel.find({
              combo_product_id: product._id,
            });

            console.log(
              `🔄 Restoring stock for combo product: ${product.title} with ${comboItems.length} items`
            );

            // Restore stock for each product in the combo
            for (const comboItem of comboItems) {
              let targetVariant = null;

              // If combo has specific variant_id, use that variant
              if (comboItem.variant_id) {
                targetVariant = await ProductVariantModel.findById(
                  comboItem.variant_id
                );
              } else {
                // If no specific variant, find the base variant of the product
                targetVariant = await ProductVariantModel.findOne({
                  product_id: comboItem.product_id,
                  variant_type: "base",
                });
              }

              if (targetVariant) {
                const oldStock = targetVariant.stock;
                targetVariant.stock += returnQuantity;
                await targetVariant.save();

                console.log(
                  `✅ Restored stock for combo item: ${targetVariant.SKU} - ${oldStock} → ${targetVariant.stock}`
                );

                // Log stock restore activity for combo item
                const headerList = await headers();
                const req = { headers: headerList };
                await logUserActivity(req, {
                  userId: session.user._id,
                  role: session.user.role,
                  actionType: "update",
                  entityType: "ProductVariant",
                  entityId: orderId,
                  description: `Restored stock for combo item ${targetVariant.SKU} (${returnQuantity} units) from combo product "${product.title}" - Order item return`,
                  metadata: {
                    productVariantId: targetVariant._id.toString(),
                    sku: targetVariant.SKU,
                    operation: "restore",
                    quantity: returnQuantity,
                    oldStock,
                    newStock: targetVariant.stock,
                    reason: "Order item return",
                    orderId,
                    isComboItem: true,
                    comboProductId: product._id.toString(),
                    comboProductTitle: product.title,
                  },
                });
              }
            }
          } else {
            // Regular product - restore stock normally
            const oldStock = productVariant.stock;
            productVariant.stock += returnQuantity;
            await productVariant.save();

            console.log(
              `✅ Restored stock for variant: ${productVariant.SKU} - ${oldStock} → ${productVariant.stock}`
            );

            // Log stock restore activity for regular product
            const headerList = await headers();
            const req = { headers: headerList };
            await logUserActivity(req, {
              userId: session.user._id,
              role: session.user.role,
              actionType: "update",
              entityType: "ProductVariant",
              entityId: orderId,
              description: `Restored stock for ${productVariant.SKU} (${returnQuantity} units) - Order item return`,
              metadata: {
                productVariantId: productVariant._id.toString(),
                sku: productVariant.SKU,
                operation: "restore",
                quantity: returnQuantity,
                oldStock,
                newStock: productVariant.stock,
                reason: "Order item return",
                orderId,
                isComboItem: false,
              },
            });
          }
        }
      }
    }

    // 🔹 UPDATE ORDER TOTALS
    await OrderModel.findByIdAndUpdate(orderId, {
      $inc: {
        return_amount: returnAmount - returnDiscountAmount,
      },
      $set: {
        updated_at: new Date(),
        return_processed_by: session.user._id,
        return_processed_at: new Date(),
      },
    });

    // 🔹 ACTIVITY LOGGING
    const headerList = await headers();
    const req = { headers: headerList };

    const productVariant = orderItem.product_variant_id as any;
    const productName = productVariant?.product_id?.title || "Unknown Product";
    const variantSKU = productVariant?.SKU || "N/A";

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: `Returned ${returnQuantity} units of ${productName} (${variantSKU}) from order`,
      metadata: {
        orderId,
        orderItemId,
        productName,
        variantSKU,
        returnQuantity,
        returnReason,
        returnAmount: returnAmount - returnDiscountAmount,
        returnedBy: session.user.name || session.user.email,
        returnedAt: new Date().toISOString(),
        actionType: "order_item_return",
        originalQuantity: orderItem.quantity,
        remainingQuantity: orderItem.quantity - returnQuantity,
        returnStatus:
          returnQuantity === orderItem.quantity ? "completed" : "requested",
      },
    });

    console.log(
      `✅ Order item return processed: ${returnQuantity} units of ${productName} (${variantSKU}) returned by ${
        session.user.name || session.user.email
      }`
    );

    return {
      success: true,
      message: `Successfully returned ${returnQuantity} units`,
      data: {
        originalItem: {
          id: orderItem._id.toString(),
          quantity: orderItem.quantity,
          returnQuantity: orderItem.return_quantity || 0,
          unitPrice: orderItem.unit_price,
        },
        returnedItem: {
          id: updatedOrderItem._id.toString(),
          quantity: updatedOrderItem.quantity,
          returnQuantity: updatedOrderItem.return_quantity || 0,
          returnStatus: updatedOrderItem.return_status,
          returnReason: updatedOrderItem.return_reason,
          returnDate: updatedOrderItem.return_date?.toISOString(),
          unitPrice: updatedOrderItem.unit_price,
        },
      },
    };
  } catch (error) {
    console.error("❌ Error processing order item return:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to process return",
    };
  }
};
