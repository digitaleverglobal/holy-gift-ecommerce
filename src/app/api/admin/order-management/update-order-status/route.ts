import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { CancelReasonModel } from "@/features/admin/generalSettings/cancelReason/schema/cancelReasonSchema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import mongoose from "mongoose";
import {
  AuthenticationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
// ═══════════════════════════════════════════════════════════════
// 🆕 NEW: Auto Follow-up Service
// ═══════════════════════════════════════════════════════════════
import {
  createFollowUpForDeliveredOrder,
} from "@/features/admin/followups/server/autoCreateFollowup";

// Status transition mapping for validation
const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: [
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  not_responding: [
    "pending",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  confirmed: [
    "confirmed",
    "processing",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  hold: [
    "hold",
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  processing: [
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  in_courier: [
    "in_courier",
    "hold",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  cod_changed: [
    "in_courier",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  delivered: ["delivered", "completed"],
  completed: [], // No updates allowed
  cancelled: ["pending", "not_responding", "processing", "cancelled"],
  pending_return: [
    "pending_return",
    "delivered",
    "completed",
    "returned",
    "damaged",
  ],
  returned: ["completed", "returned", "damaged"],
  hand_delivery: [
    "hand_delivery",
    "hand_delivery_completed",
    "delivered",
    "completed",
    "cancelled",
    "returned",
    "damaged",
  ],
  hand_delivery_completed: [], // No updates allowed
  other: [
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "in_courier",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
};

/**
 * Helper function to update product variant stock with user activity logging
 * Handles both regular products and combo products
 * @param req - Request object for logging
 * @param session - User session for logging
 * @param orderId - The order ID
 * @param operation - 'restore' to add stock back, 'reduce' to subtract stock
 * @param reason - Reason for stock update (for logging)
 */
async function updateOrderItemsStock(
  req: Request,
  session: any,
  orderId: string,
  operation: "restore" | "reduce",
  reason: string
) {
  const orderItems = await OrderItemModel.find({ order_id: orderId });
  const stockUpdateResults = [];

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
      console.log(product);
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
          `Processing combo product: ${product.title} with ${comboItems.length} items (${operation})`
        );

        // Update stock for each product in the combo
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

            if (operation === "restore") {
              targetVariant.stock += item.quantity;
            } else if (operation === "reduce") {
              targetVariant.stock -= item.quantity;
            }

            await targetVariant.save();

            const comboResult = {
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
            };

            stockUpdateResults.push(comboResult);
            console.log(
              `Stock ${operation} for combo item: ${targetVariant.SKU} - ${oldStock} → ${targetVariant.stock} (${reason})`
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
              comboError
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

        const result = {
          variantId: productVariant._id.toString(),
          sku: productVariant.SKU,
          quantity: item.quantity,
          oldStock,
          newStock: productVariant.stock,
          operation,
          reason,
          isComboItem: false,
        };

        stockUpdateResults.push(result);
        console.log(
          `Stock ${operation}: ${productVariant.SKU} - ${oldStock} → ${productVariant.stock} (${reason})`
        );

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
        `Error updating stock for product variant ${item.product_variant_id}:`,
        error
      );
      stockUpdateResults.push({
        variantId: item.product_variant_id.toString(),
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
        description: `Failed to ${operation} stock for product variant ${item.product_variant_id} - ${reason}`,
        metadata: {
          productVariantId: item.product_variant_id.toString(),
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

/**
 * PUT /api/admin/order-management/update-order-status
 * Updates order status with automatic business logic and comprehensive activity logging
 *
 * Business Rules:
 * 1. When order is marked "completed" → automatically pay any due amount
 * 2. When order is "pending_return" → stock is NOT updated (wait for confirmation)
 * 3. When order is "returned" → stock is restored to inventory
 * 4. When order is "cancelled" → stock is restored to inventory
 *
 * Activity Logging:
 * - Main order status update with detailed metadata
 * - Individual stock updates for each product variant (with order ID as entity_id)
 * - Error logging for failed stock updates
 * - Comprehensive descriptions for audit trail
 *
 * @param orderId - The order ID to update
 * @param status - The new status to set
 */
export async function PUT(req: Request) {
  try {
    const {
      orderId,
      status,
      followUpDate,
      followUpNote,
      holdReason,
      cancelReasonId,
      cancelNote,
    } = await req.json();

    console.log("📥 Request Body:", {
      orderId,
      status,
      cancelReasonId,
      cancelNote,
    });

    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthenticationError("Unauthorized");
    }
    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    const oldStatus = order.order_status;

    // Validate status transition
    const allowedStatuses = STATUS_TRANSITIONS[order.order_status];
    if (!allowedStatuses.includes(status)) {
      throw new BadRequestError(
        `Invalid status transition from ${order.order_status} to ${status}`
      );
    }

    // 🔹 BUSINESS LOGIC FOR STATUS UPDATES 🔹

    // 🔹 1. AUTO-PAY DUE AMOUNT when order is COMPLETED
    // When an order is marked as completed, automatically mark the due amount as paid
    if (status === "completed" && (order.due_amount || 0) > 0) {
      const dueAmountBeforePayment = order.due_amount || 0;

      order.paid_amount = order.grand_total;
      order.due_amount = 0;
      order.payment_status = "paid";
      order.completed_at = new Date();

      console.log(
        `Order ${orderId} completed - auto-paid due amount of ${dueAmountBeforePayment}`
      );

      // 🔹 LOG AUTO-PAYMENT ACTIVITY
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Auto-paid due amount of ৳${dueAmountBeforePayment} when order was marked as completed`,
        metadata: {
          orderId,
          oldDueAmount: dueAmountBeforePayment,
          newDueAmount: 0,
          newPaidAmount: order.grand_total,
          paymentStatus: "paid",
          autoPaymentTrigger: "order_completed",
        },
      });
    }

    // ═══════════════════════════════════════════════════════════════
    // 🆕 NEW: Auto Create Follow-up for Completed Orders
    // ═══════════════════════════════════════════════════════════════
    // Create follow-up when order is marked as completed directly
    // Only if it wasn't previously delivered (to avoid duplicates)
    if (status === "completed" && !order.delivered_at && oldStatus !== "delivered") {
      try {
        // Use completed_at as the delivery timestamp for follow-up calculation
        const completionDate = order.completed_at || new Date();

        const followUpResult = await createFollowUpForDeliveredOrder(
          orderId,
          completionDate,
          3 // 3 days after completion
        );

        if (followUpResult.success) {
          console.log(
            `✅ Auto follow-up created for completed order ${orderId}: ${followUpResult.followUp._id}`
          );

          // 🔹 LOG AUTO FOLLOW-UP CREATION ACTIVITY
          await logUserActivity(req, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "create",
            entityType: "FollowUp",
            entityId: followUpResult.followUp._id.toString(),
            description: `Automatically created follow-up for completed order ${orderId}`,
            metadata: {
              orderId: orderId,
              followUpId: followUpResult.followUp._id.toString(),
              customerId: followUpResult.followUp.customer_id.toString(),
              assignedTo: followUpResult.followUp.assigned_to?.toString(),
              scheduleDate: followUpResult.followUp.schedule_date,
              completionDate: completionDate,
              autoCreated: true,
              trigger: "order_completed_direct",
            },
          });
        } else {
          console.log(
            `ℹ️ Auto follow-up not created for completed order ${orderId}: ${followUpResult.message}`
          );
        }
      } catch (followUpError) {
        console.error(
          `❌ Error creating auto follow-up for completed order ${orderId}:`,
          followUpError
        );
        // Don't fail the order update if follow-up creation fails
      }
    }

    // 🔹 SEND COMPLETED SMS when order is COMPLETED (whether due was paid or not)
    if (status === "completed") {
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_completed",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order completed SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order completed SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order completed SMS for order ${orderId}:`,
          smsError
        );
      }
    }

    // 🔹 1x. HAND DELIVERY COMPLETED LOGIC
    // When order is hand_delivery_completed: reduce stock and mark due amount as paid
    if (status === "hand_delivery_completed") {
      // Reduce product stock
      await updateOrderItemsStock(
        req,
        session,
        orderId,
        "reduce",
        `Order hand delivery completed - reducing stock (negative stock allowed)`
      );

      console.log(
        `Order ${orderId} hand_delivery_completed - stock reduced (negative values allowed)`
      );

      // Auto-pay due amount if any
      if ((order.due_amount || 0) > 0) {
        const dueAmountBeforePayment = order.due_amount || 0;
        const currentPaidAmount = order.paid_amount || 0;

        order.paid_amount = currentPaidAmount + dueAmountBeforePayment;
        order.due_amount = 0;
        order.payment_status =
          order.paid_amount >= order.grand_total ? "paid" : "partial";

        console.log(
          `Order ${orderId} hand_delivery_completed - auto-paid due amount of ${dueAmountBeforePayment}`
        );

        // 🔹 LOG AUTO-PAYMENT ACTIVITY
        await logUserActivity(req, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "update",
          entityType: "Order",
          entityId: order._id.toString(),
          description: `Auto-paid due amount of ৳${dueAmountBeforePayment} when order was marked as hand delivery completed`,
          metadata: {
            orderId,
            oldDueAmount: dueAmountBeforePayment,
            newDueAmount: 0,
            oldPaidAmount: currentPaidAmount,
            newPaidAmount: order.paid_amount,
            paymentStatus: order.payment_status,
            autoPaymentTrigger: "hand_delivery_completed",
          },
        });
      }
    }

    // 🔹 1a. REDUCE STOCK when order is IN_COURIER
    // Reduce product variant stock when order is marked as in_courier
    if (status === "in_courier" && oldStatus !== "in_courier") {
      await updateOrderItemsStock(
        req,
        session,
        orderId,
        "reduce",
        `Order ${status} - reducing stock (negative stock allowed)`
      );

      console.log(
        `Order ${orderId} ${status} - stock reduced (negative values allowed)`
      );
    }

    // 🔹 1b. UPDATE CUSTOMER TOTAL COMPLETED ORDERS
    // Increment total_completed_order on customer when order is marked as completed, delivered, or hand_delivery_completed
    if (
      (status === "completed" ||
        status === "delivered" ||
        status === "hand_delivery_completed") &&
      oldStatus !== "completed" &&
      oldStatus !== "delivered" &&
      oldStatus !== "hand_delivery_completed"
    ) {
      try {
        const customer = await CustomerModel.findById(order.customer);
        if (customer) {
          const oldCompletedOrders = customer.total_completed_order || 0;
          customer.total_completed_order = oldCompletedOrders + 1;
          await customer.save();

          console.log(
            `Customer ${customer._id} total_completed_order updated: ${oldCompletedOrders} → ${customer.total_completed_order}`
          );

          // 🔹 LOG CUSTOMER COMPLETED ORDER UPDATE
          await logUserActivity(req, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "update",
            entityType: "Customer",
            entityId: customer._id.toString(),
            description: `Incremented customer's total completed orders from ${oldCompletedOrders} to ${customer.total_completed_order}`,
            metadata: {
              customerId: customer._id.toString(),
              customerName: customer.name,
              customerPhone: customer.phone,
              oldCompletedOrders,
              newCompletedOrders: customer.total_completed_order,
              orderId,
              orderStatus: status,
            },
          });
        } else {
          console.warn(`Customer not found for order ${orderId}`);
        }
      } catch (error) {
        console.error("Error updating customer total_completed_order:", error);
        // Don't throw error - allow order update to succeed even if customer update fails
      }
    }

    // 🔹 2. PENDING RETURN - DO NOT UPDATE STOCK YET
    // For pending returns, stock remains unchanged until return is actually confirmed
    if (status === "pending_return" && oldStatus !== "pending_return") {
      console.log(
        `Order ${orderId} set to pending_return - stock will NOT be updated until return is confirmed`
      );
      // We intentionally do NOT update stock here - stock will only be restored when status becomes "returned"
    }

    // 🔹 3. CONFIRMED RETURN - RESTORE STOCK
    // Only when return is actually confirmed (status = "returned"), restore the stock
    if (status === "returned") {
      // Only restore stock if coming from pending_return or if not already processed
      if (oldStatus === "pending_return" || !order.return_processed_at) {
        await updateOrderItemsStock(
          req,
          session,
          orderId,
          "restore",
          "Order returned - restoring stock"
        );
        order.return_processed_at = new Date();
        order.return_processed_by = session.user._id;
      } else {
        console.log(
          `Order ${orderId} already processed for return - skipping stock restoration`
        );
      }

      // 🔹 SEND RETURNED SMS TO CUSTOMER
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_returned",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order returned SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order returned SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order returned SMS for order ${orderId}:`,
          smsError
        );
      }
    }

    // 🔹 4. UPDATE LAST MODIFIED BY ADMIN
    // Track who last updated the order
    order.last_updated_by = new mongoose.Types.ObjectId(session.user._id);
    order.last_updated_at = new Date();

    // 🔹 5. OTHER STATUS-SPECIFIC LOGIC

    // Handle processing status
    if (status === "processing") {
      // 🔹 SEND PROCESSING SMS TO CUSTOMER
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_processing",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order processing SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order processing SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order processing SMS for order ${orderId}:`,
          smsError
        );
      }
    }

    // Handle hold status with follow-up date
    if (status === "hold") {
      if (followUpDate) {
        order.follow_up_date = new Date(followUpDate);
      }
      if (followUpNote) {
        order.follow_up_note = followUpNote;
      }
      if (holdReason) {
        order.hold_reason = holdReason;
      }
      order.hold_set_by = session.user._id;
      order.hold_set_at = new Date();

      console.log(
        `Order ${orderId} put on hold with follow-up date: ${followUpDate}`
      );

      // 🔹 SEND HOLD SMS TO CUSTOMER
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_hold",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order hold SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order hold SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order hold SMS for order ${orderId}:`,
          smsError
        );
      }
    }

    // Mark delivery timestamp
    if (status === "delivered" && !order.delivered_at) {
      order.delivered_at = new Date();

      // 🔹 SEND ORDER DELIVERED SMS TO CUSTOMER
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_delivered",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order delivered SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order delivered SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order delivered SMS for order ${orderId}:`,
          smsError
        );
      }

      // ═══════════════════════════════════════════════════════════════
      // 🆕 NEW: Auto Create Follow-up for Delivered Orders
      // ═══════════════════════════════════════════════════════════════
      // Automatically create a follow-up when order is delivered
      // Follow-up is assigned to the employee who confirmed the order
      // Schedule date is set to delivery date + 3 days
      try {
        const followUpResult = await createFollowUpForDeliveredOrder(
          orderId,
          order.delivered_at,
          3 // 3 days after delivery
        );

        if (followUpResult.success) {
          console.log(
            `✅ Auto follow-up created for delivered order ${orderId}: ${followUpResult.followUp._id}`
          );

          // 🔹 LOG AUTO FOLLOW-UP CREATION ACTIVITY
          await logUserActivity(req, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "create",
            entityType: "FollowUp",
            entityId: followUpResult.followUp._id.toString(),
            description: `Automatically created follow-up for delivered order ${orderId}`,
            metadata: {
              orderId: orderId,
              followUpId: followUpResult.followUp._id.toString(),
              customerId: followUpResult.followUp.customer_id.toString(),
              assignedTo: followUpResult.followUp.assigned_to?.toString(),
              scheduleDate: followUpResult.followUp.schedule_date,
              deliveryDate: order.delivered_at,
              autoCreated: true,
              trigger: "order_delivered",
            },
          });
        } else {
          console.log(
            `ℹ️ Auto follow-up not created for order ${orderId}: ${followUpResult.message}`
          );
          // Don't fail the order update if follow-up creation fails
        }
      } catch (followUpError) {
        console.error(
          `❌ Error creating auto follow-up for delivered order ${orderId}:`,
          followUpError
        );
        // Don't fail the order update if follow-up creation fails
      }
    }

    // Handle cancellation - restore stock and mark timestamp
    if (status === "cancelled") {
      console.log("🔴 Cancellation Data Received:", {
        cancelReasonId,
        cancelNote,
        cancelReasonIdType: typeof cancelReasonId,
        cancelNoteType: typeof cancelNote,
      });
      // Send order cancelled SMS to customer (best-effort)

      const populatedOrder = await OrderModel.findById(orderId).populate({
        path: "customer",
        model: CustomerModel,
      });

      if (populatedOrder && populatedOrder.customer) {
        const customer =
          typeof populatedOrder.customer === "object"
            ? populatedOrder.customer
            : null;

        if (customer && "phone" in customer && "name" in customer) {
          const formattedPhone = formatPhoneNumber(customer.phone);
          if (formattedPhone) {
            // Try the existing typo key first, then fallback to corrected key

            await sendSMS({
              templateKey: "order_cancelled",
              phoneNumber: formattedPhone,
              variables: {
                customer_name: customer.name,
                invoice_id: populatedOrder.invoice_id || orderId,
                total_amount:
                  populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
              },
            });
          }
        }
      }

      // Save cancel reason and note (always update these)
      if (cancelReasonId) {
        order.cancel_reason = new mongoose.Types.ObjectId(cancelReasonId);
        console.log("✅ Cancel reason set:", order.cancel_reason);
      } else {
        console.log("⚠️ No cancelReasonId provided");
      }
      if (cancelNote) {
        order.cancel_note = cancelNote;
        console.log("✅ Cancel note set:", order.cancel_note);
      } else {
        console.log("⚠️ No cancelNote provided");
      }

      if (!order.cancelled_at) {
        order.cancelled_at = new Date();

        // await updateOrderItemsStock(
        //   req,
        //   session,
        //   orderId,
        //   "restore",
        //   "Order cancelled - restoring stock"
        // );
      } else {
        console.log(
          `Order ${orderId} already cancelled - skipping stock restoration`
        );
      }
    }

    // Handle confirmed orders
    if (status === "confirmed") {
      // You could add inventory reservation logic here if needed
      console.log(`Order ${orderId} confirmed - inventory reserved`);

      // 🔹 SEND ORDER CONFIRMED SMS TO CUSTOMER
      try {
        // Populate customer information if not already populated
        const populatedOrder = await OrderModel.findById(orderId).populate(
          "customer"
        );

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            // Format phone number to 8801XXXXXXXXX format
            let formattedPhone = customer.phone.replace(/\D/g, ""); // Remove non-digits
            if (formattedPhone.startsWith("0")) {
              formattedPhone = "880" + formattedPhone.substring(1);
            } else if (!formattedPhone.startsWith("880")) {
              formattedPhone = "880" + formattedPhone;
            }

            // Send SMS using order_confirmed template
            const smsResult = await sendSMS({
              templateKey: "order_confirmed",
              phoneNumber: formattedPhone,
              variables: {
                customer_name: customer.name,
                invoice_id: populatedOrder.invoice_id || orderId,
                invoice_due: populatedOrder.grand_total?.toString() || "0",
              },
            });

            if (smsResult.success) {
              console.log(
                `✅ Order confirmed SMS sent successfully to ${formattedPhone}`
              );
            } else {
              console.warn(
                `⚠️ Failed to send order confirmed SMS: ${smsResult.message}`
              );
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order confirmed SMS for order ${orderId}:`,
          smsError
        );
        // Don't throw - allow order update to succeed even if SMS fails
      }
    }

    // Handle in_courier status
    if (status === "in_courier" && !order.courier_submitted_at) {
      order.courier_submitted_at = new Date();

      // 🔹 SEND IN COURIER SMS TO CUSTOMER
      try {
        const populatedOrder = await OrderModel.findById(orderId).populate({
          path: "customer",
          model: CustomerModel,
        });

        if (populatedOrder && populatedOrder.customer) {
          const customer =
            typeof populatedOrder.customer === "object"
              ? populatedOrder.customer
              : null;

          if (customer && "phone" in customer && "name" in customer) {
            const formattedPhone = formatPhoneNumber(customer.phone);
            if (formattedPhone) {
              const smsResult = await sendSMS({
                templateKey: "order_in_courier",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: populatedOrder.invoice_id || orderId,
                  total_amount:
                    populatedOrder.grand_total?.toFixed(2).toString() || "0.00",
                  courier_invoice:
                    (populatedOrder as any).courier_inv_id || "Pending",
                },
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order in courier SMS sent successfully to ${formattedPhone}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send order in courier SMS: ${smsResult.message}`
                );
              }
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending order in courier SMS for order ${orderId}:`,
          smsError
        );
      }
    }

    // 🔹 MAIN ORDER STATUS UPDATE ACTIVITY LOG
    // Fetch cancel reason name if provided
    let cancelReasonName = null;
    if (status === "cancelled" && cancelReasonId) {
      const cancelReason = await CancelReasonModel.findById(cancelReasonId);
      cancelReasonName = cancelReason?.name || null;
    }

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: order._id.toString(),
      description: `Updated order status from ${oldStatus} to ${status}${
        status === "completed" && (order.due_amount || 0) > 0
          ? " and auto-paid due amount"
          : ""
      }${
        status === "in_courier" && oldStatus !== "in_courier"
          ? " and reduced product stock (negative allowed)"
          : ""
      }${
        (status === "completed" ||
          status === "delivered" ||
          status === "hand_delivery_completed") &&
        oldStatus !== "completed" &&
        oldStatus !== "delivered" &&
        oldStatus !== "hand_delivery_completed"
          ? " and incremented customer completed orders"
          : ""
      }${
        (status === "returned" || status === "cancelled") &&
        (oldStatus === "pending_return" ||
          !order.return_processed_at ||
          !order.cancelled_at)
          ? " and restored inventory stock"
          : ""
      }${
        status === "hold"
          ? ` with ${
              followUpDate
                ? `follow-up date: ${new Date(
                    followUpDate
                  ).toLocaleDateString()}`
                : "no follow-up date"
            }${holdReason ? ` (Reason: ${holdReason})` : ""}`
          : ""
      }${
        status === "cancelled" && cancelReasonName
          ? ` (Cancel Reason: ${cancelReasonName}${
              cancelNote ? `, Note: ${cancelNote}` : ""
            })`
          : ""
      }`,
      metadata: {
        newStatus: status,
        oldStatus: oldStatus,
        autoPaidDue: status === "completed" && (order.due_amount || 0) > 0,
        stockReduced: status === "in_courier" && oldStatus !== "in_courier",
        customerCompletedOrderUpdated:
          (status === "completed" ||
            status === "delivered" ||
            status === "hand_delivery_completed") &&
          oldStatus !== "completed" &&
          oldStatus !== "delivered" &&
          oldStatus !== "hand_delivery_completed",
        stockRestored:
          (status === "returned" &&
            (oldStatus === "pending_return" || !order.return_processed_at)) ||
          (status === "cancelled" && !order.cancelled_at),
        dueAmountCleared: status === "completed" ? order.due_amount || 0 : 0,
        holdInformation:
          status === "hold"
            ? {
                followUpDate: followUpDate || null,
                followUpNote: followUpNote || null,
                holdReason: holdReason || null,
                holdSetBy: session.user._id,
                holdSetAt: new Date(),
              }
            : null,
        cancelInformation:
          status === "cancelled"
            ? {
                cancelReasonId: cancelReasonId || null,
                cancelReasonName: cancelReasonName || null,
                cancelNote: cancelNote || null,
              }
            : null,
        timestampsUpdated: {
          completed_at: status === "completed",
          delivered_at: status === "delivered" && !order.delivered_at,
          cancelled_at: status === "cancelled" && !order.cancelled_at,
          return_processed_at:
            status === "returned" && !order.return_processed_at,
          courier_submitted_at:
            status === "in_courier" && !order.courier_submitted_at,
          hold_set_at: status === "hold",
        },
      },
    });

    // Update order status
    order.order_status = status;
    order.order_status_added_at = new Date(); // Add timestamp when status is updated
    await order.save();

    return createSuccessResponse(
      order,
      200,
      "Order status updated successfully"
    );
  } catch (error) {
    console.error("Error updating order status:", error);
    return handleApiError(error);
  }
}
