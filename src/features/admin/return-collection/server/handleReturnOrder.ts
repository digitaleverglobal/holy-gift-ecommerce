"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

/**
 * Create a mock request-like object for server actions
 * Since server actions don't have access to Request object,
 * we create a minimal headers object that logUserActivity can accept
 */
function createMockRequestForLogging() {
  const mockHeaders = new Map([
    ["user-agent", "server-action"],
    ["x-forwarded-for", "server-action"],
  ]);

  return {
    headers: {
      get: (key: string) => mockHeaders.get(key) || null,
    },
  };
}

/**
 * Helper function to restore stock for returned orders
 */
async function restoreOrderStock(
  orderId: string,
  userId: string,
  userRole: string
) {
  const orderItems = await OrderItemModel.find({ order_id: orderId });
  const stockUpdateResults = [];
  const mockReq = createMockRequestForLogging();

  for (const item of orderItems) {
    try {
      const productVariant = await ProductVariantModel.findById(
        item.product_variant_id
      ).populate("product_id");

      if (!productVariant) {
        console.warn(
          `Product variant ${item.product_variant_id} not found for order item ${item._id}`
        );
        continue;
      }

      const product = await ProductModel.findById(productVariant.product_id);

      if (!product) {
        console.warn(
          `Product not found for variant ${item.product_variant_id}`
        );
        continue;
      }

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
          try {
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

            if (!targetVariant) {
              console.warn(
                `Target variant not found for combo item in product ${product.title}`
              );
              continue;
            }

            const oldStock = targetVariant.stock;
            targetVariant.stock += item.quantity;
            await targetVariant.save();

            const comboResult = {
              variantId: targetVariant._id.toString(),
              sku: targetVariant.SKU,
              quantity: item.quantity,
              oldStock,
              newStock: targetVariant.stock,
              isComboItem: true,
              comboProductId: product._id.toString(),
              comboProductTitle: product.title,
            };

            stockUpdateResults.push(comboResult);

            console.log(
              `✅ Restored stock for combo item: ${targetVariant.SKU} - ${oldStock} → ${targetVariant.stock} (Order returned)`
            );

            // Log stock update activity for combo item
            await logUserActivity(mockReq, {
              userId,
              role: userRole,
              actionType: "update",
              entityType: "Order",
              entityId: orderId,
              description: `Restored stock for combo item ${targetVariant.SKU} (${item.quantity} units) from combo product "${product.title}" - Order returned`,
              metadata: {
                productVariantId: targetVariant._id.toString(),
                sku: targetVariant.SKU,
                operation: "restore",
                quantity: item.quantity,
                oldStock,
                newStock: targetVariant.stock,
                reason: "Order returned",
                orderId,
                isComboItem: true,
                comboProductId: product._id.toString(),
                comboProductTitle: product.title,
              },
            });
          } catch (comboError) {
            console.error(
              `Error restoring stock for combo item in ${product.title}:`,
              comboError
            );

            stockUpdateResults.push({
              comboProductId: product._id.toString(),
              comboProductTitle: product.title,
              error:
                comboError instanceof Error
                  ? comboError.message
                  : "Unknown error",
              isComboItem: true,
            });

            // Log combo item stock restoration error
            await logUserActivity(mockReq, {
              userId,
              role: userRole,
              actionType: "update",
              entityType: "Order",
              entityId: orderId,
              description: `Failed to restore stock for combo item in product "${product.title}" - Order returned`,
              metadata: {
                comboProductId: product._id.toString(),
                comboProductTitle: product.title,
                operation: "restore",
                quantity: item.quantity,
                error:
                  comboError instanceof Error
                    ? comboError.message
                    : "Unknown error",
                reason: "Order returned",
                orderId,
                isComboItem: true,
              },
            });
          }
        }
      } else {
        // Regular product - restore stock normally
        const oldStock = productVariant.stock;
        productVariant.stock += item.quantity;
        await productVariant.save();

        const result = {
          variantId: productVariant._id.toString(),
          sku: productVariant.SKU,
          quantity: item.quantity,
          oldStock,
          newStock: productVariant.stock,
          isComboItem: false,
        };

        stockUpdateResults.push(result);

        console.log(
          `✅ Stock restored: ${productVariant.SKU} - ${oldStock} → ${productVariant.stock} (Order returned)`
        );

        // 🔹 LOG STOCK UPDATE ACTIVITY for each product variant
        await logUserActivity(mockReq, {
          userId,
          role: userRole,
          actionType: "update",
          entityType: "Order",
          entityId: orderId,
          description: `Restored stock for ${productVariant.SKU} (${item.quantity} units) - Order returned`,
          metadata: {
            productVariantId: productVariant._id.toString(),
            sku: productVariant.SKU,
            operation: "restore",
            quantity: item.quantity,
            oldStock,
            newStock: productVariant.stock,
            reason: "Order returned",
            orderId,
            isComboItem: false,
          },
        });
      }
    } catch (error) {
      console.error(
        `Error restoring stock for product variant ${item.product_variant_id}:`,
        error
      );

      stockUpdateResults.push({
        variantId: item.product_variant_id.toString(),
        error: error instanceof Error ? error.message : "Unknown error",
      });

      // 🔹 LOG STOCK UPDATE ERROR
      await logUserActivity(mockReq, {
        userId,
        role: userRole,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Failed to restore stock for product variant ${item.product_variant_id} - Order returned`,
        metadata: {
          productVariantId: item.product_variant_id.toString(),
          operation: "restore",
          quantity: item.quantity,
          error: error instanceof Error ? error.message : "Unknown error",
          reason: "Order returned",
          orderId,
        },
      });
    }
  }

  return stockUpdateResults;
}

/**
 * Handle bulk return of orders
 * Updates order status to "returned", restores inventory stock, and logs activity
 *
 * @param orderIds - Array of order IDs to mark as returned
 * @returns Update result with number of modified orders
 */
export const handleReturnOrder = async (orderIds: string[]) => {
  const session = await getServerAuthSession();
  if (!session || !session.user) {
    throw new AuthorizationError("Unauthorized");
  }

  await connectToDatabase();

  // Fetch orders before update to get old status
  const orders = await OrderModel.find({ invoice_id: { $in: orderIds } });

  if (orders.length === 0) {
    throw new Error("No orders found with the provided IDs");
  }

  // Create mock request for logging
  const mockReq = createMockRequestForLogging();

  // Process each order individually for proper logging and stock restoration
  const results = [];

  for (const order of orders) {
    try {
      const oldStatus = order.order_status;

      // Only restore stock if not already processed
      let stockRestored = false;
      if (!order.return_processed_at) {
        const stockResults = await restoreOrderStock(
          order._id.toString(),
          session.user._id,
          session.user.role
        );
        stockRestored = stockResults.length > 0;
      }

      // Update order status
      order.order_status = "returned";
      order.return_processed_by = session.user._id;
      order.return_processed_at = new Date();
      await order.save();

      // 🔹 MAIN ORDER STATUS UPDATE ACTIVITY LOG
      await logUserActivity(mockReq, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Bulk updated order status from ${oldStatus} to returned${
          stockRestored ? " and restored inventory stock" : ""
        }`,
        metadata: {
          orderId: order._id.toString(),
          invoiceId: order.invoice_id,
          newStatus: "returned",
          oldStatus: oldStatus,
          stockRestored,
          bulkOperation: true,
          totalOrdersInBatch: orderIds.length,
          timestampsUpdated: {
            return_processed_at: true,
          },
        },
      });

      results.push({
        orderId: order._id.toString(),
        success: true,
        stockRestored,
      });
    } catch (error) {
      console.error(`Error processing order ${order._id}:`, error);

      // 🔹 LOG ERROR
      await logUserActivity(mockReq, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Failed to process return for order ${order.invoice_id}`,
        metadata: {
          orderId: order._id.toString(),
          invoiceId: order.invoice_id,
          error: error instanceof Error ? error.message : "Unknown error",
          bulkOperation: true,
        },
      });

      results.push({
        orderId: order._id.toString(),
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  const successCount = results.filter((r) => r.success).length;

  return {
    modifiedCount: successCount,
    totalProcessed: results.length,
    results,
  };
};
