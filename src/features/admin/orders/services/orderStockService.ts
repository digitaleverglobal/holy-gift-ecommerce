import { ProductVariantModel } from "@/database/models";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

export interface StockUpdateResult {
  variantId?: string;
  sku?: string;
  quantity?: number;
  oldStock?: number;
  newStock?: number;
  operation: "restore" | "reduce";
  reason: string;
  isComboItem?: boolean;
  comboProductId?: string;
  comboProductTitle?: string;
  error?: string;
}

/**
 * Update product variant stock for every item of an order.
 * Handles both regular products and combo products (a combo reduces/restores
 * each of its member variants).
 *
 * Shared by the courier flows so a reduce (order sent to Steadfast) and its
 * inverse (order unlinked from the courier) can never walk different item sets.
 */
export async function updateOrderItemsStock(
  req: any,
  session: any,
  orderId: string,
  operation: "restore" | "reduce",
  reason: string,
): Promise<StockUpdateResult[]> {
  const orderItems = await OrderItemModel.find({ order_id: orderId });
  const stockUpdateResults: StockUpdateResult[] = [];

  for (const item of orderItems) {
    const productVariantId = item.product_variant_id;
    // Channel items may be deliberately unmapped; never mutate internal stock for them.
    if (!productVariantId) continue;
    try {
      const productVariant = await ProductVariantModel.findById(
        productVariantId,
      );

      if (!productVariant) {
        console.warn(
          `Product variant ${productVariantId} not found for order item ${item._id}`,
        );
        continue;
      }

      const product = await ProductModel.findById(productVariant.product_id);

      if (!product) {
        console.warn(`Product not found for variant ${productVariantId}`);
        continue;
      }

      // Check if this is a combo product
      if (product.type === "combo") {
        // Find all products/variants that are part of this combo
        const comboItems = await ProductComboModel.find({
          combo_product_id: product._id,
        });

        console.log(
          `Processing combo product: ${product.title} with ${comboItems.length} items (${operation})`,
        );

        // Update stock for each product in the combo
        for (const comboItem of comboItems) {
          try {
            let targetVariant = null;

            // If combo has specific variant_id, use that variant
            if (comboItem.variant_id) {
              targetVariant = await ProductVariantModel.findById(
                comboItem.variant_id,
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
                `Target variant not found for combo item in product ${product.title}`,
              );
              continue;
            }

            const oldStock = targetVariant.stock;

            if (operation === "restore") {
              targetVariant.stock += item.quantity;
            } else if (operation === "reduce") {
              targetVariant.stock -= item.quantity;
            }

            await targetVariant.save();

            stockUpdateResults.push({
              variantId: targetVariant._id.toString(),
              sku: targetVariant.SKU,
              quantity: item.quantity,
              oldStock,
              newStock: targetVariant.stock,
              operation,
              reason: `${reason} (Combo: ${product.title})`,
              isComboItem: true,
              comboProductId: product._id.toString(),
              comboProductTitle: product.title,
            });

            console.log(
              `Stock ${operation} for combo item: ${targetVariant.SKU} - ${oldStock} → ${targetVariant.stock} (${reason})`,
            );

            // Log stock update activity for combo item
            await logUserActivity(req, {
              userId: session.user._id,
              role: session.user.role,
              actionType: "update",
              entityType: "ProductVariant",
              entityId: orderId,
              description: `${
                operation === "restore" ? "Restored" : "Reduced"
              } stock for combo item ${targetVariant.SKU} (${
                item.quantity
              } units) from combo product "${product.title}" - ${reason}`,
              metadata: {
                productVariantId: targetVariant._id.toString(),
                sku: targetVariant.SKU,
                operation,
                quantity: item.quantity,
                oldStock,
                newStock: targetVariant.stock,
                reason,
                orderId,
                isComboItem: true,
                comboProductId: product._id.toString(),
                comboProductTitle: product.title,
              },
            });
          } catch (comboError) {
            console.error(
              `Error updating stock for combo item in ${product.title}:`,
              comboError,
            );
            stockUpdateResults.push({
              comboProductId: product._id.toString(),
              comboProductTitle: product.title,
              error:
                comboError instanceof Error
                  ? comboError.message
                  : "Unknown error",
              operation,
              reason,
              isComboItem: true,
            });
          }
        }
      } else {
        // Regular product - update stock normally
        const oldStock = productVariant.stock;

        if (operation === "restore") {
          productVariant.stock += item.quantity;
        } else if (operation === "reduce") {
          productVariant.stock -= item.quantity;
        }

        await productVariant.save();

        stockUpdateResults.push({
          variantId: productVariant._id.toString(),
          sku: productVariant.SKU,
          quantity: item.quantity,
          oldStock,
          newStock: productVariant.stock,
          operation,
          reason,
          isComboItem: false,
        });

        // Log stock update activity for regular product
        await logUserActivity(req, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "update",
          entityType: "ProductVariant",
          entityId: orderId,
          description: `${
            operation === "restore" ? "Restored" : "Reduced"
          } stock for ${productVariant.SKU} (${
            item.quantity
          } units) - ${reason}`,
          metadata: {
            productVariantId: productVariant._id.toString(),
            sku: productVariant.SKU,
            operation,
            quantity: item.quantity,
            oldStock,
            newStock: productVariant.stock,
            reason,
            orderId,
            isComboItem: false,
          },
        });
      }
    } catch (error) {
      console.error(
        `Error updating stock for product variant ${productVariantId}:`,
        error,
      );
      stockUpdateResults.push({
        variantId: productVariantId.toString(),
        error: error instanceof Error ? error.message : "Unknown error",
        operation,
        reason,
      });

      // Log stock update error
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "ProductVariant",
        entityId: orderId,
        description: `Failed to ${operation} stock for product variant ${productVariantId} - ${reason}`,
        metadata: {
          productVariantId: productVariantId.toString(),
          operation,
          quantity: item.quantity,
          error: error instanceof Error ? error.message : "Unknown error",
          reason,
          orderId,
        },
      });
    }
  }

  return stockUpdateResults;
}
