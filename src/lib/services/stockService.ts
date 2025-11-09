import mongoose from "mongoose";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";

/**
 * Reduces stock for all items in an order
 * @param orderId - The ID of the order
 * @returns Object with success status and details
 */
export async function reduceStockForOrder(
  orderId: string | mongoose.Types.ObjectId
): Promise<{
  success: boolean;
  itemsUpdated: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let itemsUpdated = 0;

  try {
    // Get all order items
    const orderItems = await OrderItemModel.find({ order_id: orderId });

    if (orderItems.length === 0) {
      return {
        success: false,
        itemsUpdated: 0,
        errors: ["No order items found for this order"],
      };
    }

    // Update stock for each item
    for (const item of orderItems) {
      if (item.product_variant_id && item.quantity) {
        try {
          const result = await ProductVariantModel.findByIdAndUpdate(
            item.product_variant_id,
            {
              $inc: { stock: -item.quantity },
            },
            { new: true }
          );

          if (result) {
            itemsUpdated++;
            console.log(
              `Stock reduced for variant ${item.product_variant_id}: ${result.stock} (decreased by ${item.quantity})`
            );
          } else {
            errors.push(`Product variant ${item.product_variant_id} not found`);
          }
        } catch (error: any) {
          const errorMsg = `Failed to update stock for variant ${item.product_variant_id}: ${error.message}`;
          errors.push(errorMsg);
          console.error(errorMsg, error);
        }
      } else {
        errors.push(
          `Order item ${item._id} missing product_variant_id or quantity`
        );
      }
    }

    return {
      success: errors.length === 0,
      itemsUpdated,
      errors,
    };
  } catch (error: any) {
    console.error(`Error reducing stock for order ${orderId}:`, error);
    return {
      success: false,
      itemsUpdated,
      errors: [error.message || "Unknown error occurred"],
    };
  }
}

/**
 * Restores stock for all items in an order (e.g., when order is cancelled)
 * @param orderId - The ID of the order
 * @returns Object with success status and details
 */
export async function restoreStockForOrder(
  orderId: string | mongoose.Types.ObjectId
): Promise<{
  success: boolean;
  itemsUpdated: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let itemsUpdated = 0;

  try {
    // Get all order items
    const orderItems = await OrderItemModel.find({ order_id: orderId });

    if (orderItems.length === 0) {
      return {
        success: false,
        itemsUpdated: 0,
        errors: ["No order items found for this order"],
      };
    }

    // Restore stock for each item
    for (const item of orderItems) {
      if (item.product_variant_id && item.quantity) {
        try {
          const result = await ProductVariantModel.findByIdAndUpdate(
            item.product_variant_id,
            {
              $inc: { stock: item.quantity },
            },
            { new: true }
          );

          if (result) {
            itemsUpdated++;
            console.log(
              `Stock restored for variant ${item.product_variant_id}: ${result.stock} (increased by ${item.quantity})`
            );
          } else {
            errors.push(`Product variant ${item.product_variant_id} not found`);
          }
        } catch (error: any) {
          const errorMsg = `Failed to restore stock for variant ${item.product_variant_id}: ${error.message}`;
          errors.push(errorMsg);
          console.error(errorMsg, error);
        }
      } else {
        errors.push(
          `Order item ${item._id} missing product_variant_id or quantity`
        );
      }
    }

    return {
      success: errors.length === 0,
      itemsUpdated,
      errors,
    };
  } catch (error: any) {
    console.error(`Error restoring stock for order ${orderId}:`, error);
    return {
      success: false,
      itemsUpdated,
      errors: [error.message || "Unknown error occurred"],
    };
  }
}
