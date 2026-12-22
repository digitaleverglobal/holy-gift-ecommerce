import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import {
  getOrderStatusSnapshot,
  getActsAsFromSnapshot,
  getEffectiveTransitionsFromSnapshot,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import { z } from "zod";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionForStatusChange } from "@/features/admin/permission/lib/orderStatusPermission";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import nodemailer from "nodemailer";
import { CustomerModel } from "@/database/models";
import mongoose from "mongoose";

// Validation schema for bulk status update
const bulkStatusUpdateSchema = z.object({
  orderIds: z.array(z.string()).min(1, "At least one order ID is required"),
  newStatus: z.string().min(1, "New status is required"),
});

/**
 * Bulk Status Update API Route
 *
 * Updates the status of multiple orders based on status transition rules
 */
export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Authentication required");
    }

    // Database connection
    await connectToDatabase();

    // Parse and validate request body
    const body = await request.json();
    const { orderIds, newStatus } = bulkStatusUpdateSchema.parse(body);

    const missing = await missingPermissions([
      PERMISSIONS.ORDER.BULK_UPDATE_STATUS,
      permissionForStatusChange(String(newStatus)),
    ]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }

    // Fetch the orders to validate current statuses
    const orders = await OrderModel.find({
      _id: { $in: orderIds },
    }).select("order_status _id courier_submitted_at");

    if (orders.length === 0) {
      throw new BadRequestError("No orders found with the provided IDs");
    }

    // ═══ REGISTRY-BACKED VALIDATION + BEHAVIOR RESOLUTION (plan §8/§10) ═══
    // One snapshot per request; every order is validated against the same
    // effective map (built-in matrix ∪ custom edges) that the single-update
    // API and the UI dropdowns use. in_courier is never a manual target —
    // Steadfast submission is its only setter (stock protection).
    const statusSnapshot = await getOrderStatusSnapshot();
    const newActsAs = getActsAsFromSnapshot(statusSnapshot, newStatus);

    // Validate status transitions for each order
    const invalidTransitions: string[] = [];
    const validOrderIds: string[] = [];
    const ordersForStockReduction: string[] = [];

    orders.forEach((order) => {
      const currentStatus = order.order_status;
      const allowedStatuses = getEffectiveTransitionsFromSnapshot(
        statusSnapshot,
        currentStatus
      );

      if (allowedStatuses.includes(newStatus)) {
        validOrderIds.push(order._id.toString());

        // Track orders that need stock reduction (first entry into an
        // in_courier(-like) state — customs cannot act as in_courier, so in
        // practice this only fires for the built-in in_courier which the
        // Steadfast flow owns; kept acts_as-safe for v2).
        if (newActsAs === "in_courier" && !order.courier_submitted_at) {
          ordersForStockReduction.push(order._id.toString());
        }
      } else {
        invalidTransitions.push(
          `Order ${order._id}: ${currentStatus} -> ${newStatus}`
        );
      }
    });

    // If no valid transitions, return error
    if (validOrderIds.length === 0) {
      throw new BadRequestError(
        `No valid status transitions found. Invalid transitions: ${invalidTransitions.join(
          ", "
        )}`
      );
    }

    // Handle stock reduction for in_courier status
    let stockReductionResults: any[] = [];
    if (ordersForStockReduction.length > 0) {
      // Fetch order items for orders that need stock reduction
      const orderItems = await OrderItemModel.find({
        order_id: { $in: ordersForStockReduction },
      }).select("order_id product_variant_id quantity");

      // Group items by product variant to batch update and track which orders contain each variant
      const variantStockUpdates = new Map<
        string,
        { quantity: number; orderIds: string[] }
      >();

      orderItems.forEach((item) => {
        const variantId = item.product_variant_id.toString();
        const orderId = item.order_id.toString();
        const existing = variantStockUpdates.get(variantId) || {
          quantity: 0,
          orderIds: [],
        };

        existing.quantity += item.quantity;
        if (!existing.orderIds.includes(orderId)) {
          existing.orderIds.push(orderId);
        }

        variantStockUpdates.set(variantId, existing);
      });

      // Update stock for each variant
      for (const [variantId, data] of variantStockUpdates.entries()) {
        try {
          const variant = await ProductVariantModel.findById(variantId);

          if (!variant) {
            stockReductionResults.push({
              variantId,
              success: false,
              message: "Variant not found",
            });
            continue;
          }

          // Fetch product title
          const product = await ProductModel.findById(variant.product_id);
          const productTitle = product?.title || "Unknown Product";

          // Reduce stock (allow negative stock)
          const newStock = variant.stock - data.quantity;
          await ProductVariantModel.findByIdAndUpdate(variantId, {
            stock: newStock,
          });

          stockReductionResults.push({
            variantId,
            sku: variant.SKU,
            previousStock: variant.stock,
            reducedBy: data.quantity,
            newStock: newStock,
            success: true,
          });

          // Log activity for stock reduction for each order that contains this variant
          for (const orderId of data.orderIds) {
            await logUserActivity(request, {
              userId: session.user._id,
              role: session.user.role,
              actionType: "update",
              entityType: "Order",
              entityId: orderId,
              description: `Stock reduced for ${productTitle} (bulk order status update to in_courier). Total variant stock: ${variant.stock} → ${newStock}`,
              metadata: {
                variantId: variantId,
                variantSKU: variant.SKU,
                productTitle: productTitle,
                previousStock: variant.stock,
                newStock: newStock,
                totalQuantityReduced: data.quantity,
                reason: "bulk_status_update_to_in_courier",
                affectedOrders: data.orderIds,
              },
            });
          }
        } catch (error) {
          console.error(
            `Failed to reduce stock for variant ${variantId}:`,
            error
          );
          stockReductionResults.push({
            variantId,
            success: false,
            message: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }
    }

    // Stamp confirmed_at only on orders that are not already confirmed.
    // Must run before the status update below, which would make this filter miss them.
    if (newActsAs === "confirmed") {
      await OrderModel.updateMany(
        { _id: { $in: validOrderIds }, order_status: { $ne: "confirmed" } },
        { $set: { confirmed_at: new Date() } },
      );
    }

    // Update valid orders
    const updateData: any = {
      order_status: newStatus,
      order_status_added_at: new Date(),
      last_updated_by: new mongoose.Types.ObjectId(session.user._id),
      last_updated_at: new Date(),
    };

    // Set courier_submitted_at for in_courier(-like) status
    if (newActsAs === "in_courier") {
      updateData.courier_submitted_at = new Date();
    }

    const updateResult = await OrderModel.updateMany(
      { _id: { $in: validOrderIds } },
      updateData
    );

    // 🔹 SEND SMS TO CUSTOMERS FOR CONFIRMED(-LIKE) ORDERS
    const smsResults: any[] = [];
    if (newActsAs === "confirmed") {
      // Fetch orders with customer details
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            console.log(customer);
            if (customer.phone && customer.name) {
              // Format phone number using helper
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              console.log({
                customer_name: customer.name,
                invoice_id: order.invoice_id || order._id.toString(),
                total_amount: order.grand_total.toFixed(2).toString(),
              });

              // Send SMS using order_confirmed template
              const smsResult = await sendSMS({
                templateKey: "order_confirmed",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  invoice_due: order.grand_total.toFixed(2).toString(),
                },
              });
              console.log(smsResult);
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
              });

              if (smsResult.success) {
                console.log(
                  `✅ Order confirmed SMS sent to ${formattedPhone} for order ${order._id}`
                );
              } else {
                console.warn(
                  `⚠️ Failed to send SMS for order ${order._id}: ${smsResult.message}`
                );
              }
            }
          }
        } catch (smsError) {
          console.error(
            `❌ Error sending SMS for order ${order._id}:`,
            smsError
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error:
              smsError instanceof Error ? smsError.message : "Unknown error",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR DELIVERED ORDERS
    if (newActsAs === "delivered") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_delivered",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "delivered",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending delivered SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "delivered",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR COMPLETED ORDERS
    if (newActsAs === "completed") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_completed",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "completed",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending completed SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "completed",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR IN_COURIER ORDERS
    if (newActsAs === "in_courier") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_in_courier",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                  courier_invoice: (order as any).courier_inv_id || "Pending",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "in_courier",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending in_courier SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "in_courier",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR RETURNED ORDERS
    if (newActsAs === "returned") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_returned",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "returned",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending returned SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "returned",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR PROCESSING ORDERS
    if (newActsAs === "processing") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_processing",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "processing",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending processing SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "processing",
          });
        }
      }
    }

    // 🔹 SEND SMS FOR HOLD ORDERS
    if (newActsAs === "hold") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone && customer.name) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");
              const smsResult = await sendSMS({
                templateKey: "order_hold",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name,
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });
              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: smsResult.success,
                message: smsResult.message,
                type: "hold",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending hold SMS for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "hold",
          });
        }
      }
    }

    // 🔹 SEND SMS & EMAIL TO CUSTOMERS FOR CANCELLED ORDERS
    if (newActsAs === "cancelled") {
      const ordersWithCustomers = await OrderModel.find({
        _id: { $in: validOrderIds },
      }).populate({ path: "customer", model: CustomerModel });

      for (const order of ordersWithCustomers) {
        try {
          if (order.customer && typeof order.customer === "object") {
            const customer = order.customer as any;
            if (customer.phone || customer.email) {
              const formattedPhone = formatPhoneNumber(customer.phone || "");

              // Send cancellation SMS (try DB key, fall back to corrected key)
              let cancelSmsResult = await sendSMS({
                templateKey: "order_cancelled",
                phoneNumber: formattedPhone,
                variables: {
                  customer_name: customer.name || "",
                  invoice_id: order.invoice_id || order._id.toString(),
                  total_amount:
                    order.grand_total?.toFixed(2).toString() || "0.00",
                },
              });

              smsResults.push({
                orderId: order._id.toString(),
                phone: formattedPhone,
                success: cancelSmsResult.success,
                message: cancelSmsResult.message,
                type: "cancel",
              });
            }
          }
        } catch (err) {
          console.error(
            `❌ Error sending cancel notifications for order ${order._id}:`,
            err
          );
          smsResults.push({
            orderId: order._id.toString(),
            success: false,
            error: err instanceof Error ? err.message : "Unknown",
            type: "cancel",
          });
        }
      }
    }

    // Log activity for each updated order
    for (const orderId of validOrderIds) {
      const order = orders.find((o) => o._id.toString() === orderId);
      if (order) {
        await logUserActivity(request, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "update",
          entityType: "Order",
          entityId: orderId,
          description: `Bulk status update from ${
            order.order_status
          } to ${newStatus}${
            newActsAs === "in_courier" && !order.courier_submitted_at
              ? " and reduced product stock"
              : ""
          }`,
          metadata: {
            oldStatus: order.order_status,
            newStatus: newStatus,
            bulkUpdate: true,
            stockReduced:
              newActsAs === "in_courier" && !order.courier_submitted_at,
          },
        });
      }
    }

    // Prepare response data
    const responseData = {
      updatedCount: updateResult.modifiedCount,
      requestedCount: orderIds.length,
      newStatus: newStatus,
      stockReduction:
        stockReductionResults.length > 0
          ? {
              total: stockReductionResults.length,
              successful: stockReductionResults.filter((r) => r.success)
                .length,
              failed: stockReductionResults.filter((r) => !r.success).length,
              details: stockReductionResults,
            }
          : undefined,
      smsNotifications:
        smsResults.length > 0
          ? {
              total: smsResults.length,
              successful: smsResults.filter((r) => r.success).length,
              failed: smsResults.filter((r) => !r.success).length,
              details: smsResults,
            }
          : undefined,
      invalidTransitions:
        invalidTransitions.length > 0 ? invalidTransitions : undefined,
    };

    const message = `Successfully updated ${updateResult.modifiedCount} order(s)${
      stockReductionResults.length > 0
        ? ` and reduced stock for ${
            stockReductionResults.filter((r) => r.success).length
          } product variant(s)`
        : ""
    }${
      smsResults.length > 0
        ? ` and sent ${smsResults.filter((r) => r.success).length}/${
            smsResults.length
          } SMS notifications`
        : ""
    }`;

    return createSuccessResponse(responseData, StatusCodes.OK, message);
  } catch (error) {
    console.error("Bulk Status Update API Error:", error);
    return handleApiError(error);
  }
}
