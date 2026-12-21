"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel, OrderItemModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { headers } from "next/headers";
import mongoose from "mongoose";
import { CustomerModel } from "../../customer/schema/customerSchema";
import { ensureNextBirthdayFollowUpForCustomer } from "../../followups/server/birthdayFollowupService";
import {
  PERMISSIONS,
  type PermissionCode,
} from "@/features/admin/permission/lib/constants";
import { permissionForStatusChange } from "@/features/admin/permission/lib/orderStatusPermission";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

// Helper: which order-status values we treat as "completed"
const COMPLETED_STATUSES = new Set([
  "completed",
  "delivered",
  "hand_delivery_completed",
]);

interface ICustomerUpdate {
  name?: string;
  phone?: string;
  alternative_phone?: string;
  email?: string;
  address?: string;
  district?: string;
  total_order?: number;
  total_completed_order?: number;
  date_of_birth?: Date | null;
}

interface IOrderUpdate {
  district?: string;
  shipping_address?: string;
  order_source?: string;
  order_tag?: string;
  customer_tag?: string;
  shipping_charge?: number;
  discount_type?: string;
  discount_amount?: number;
  coupon_amount?: number;
  paid_amount?: number;
  advance_payment?: number;
  courier_charge_to_me?: number;
  order_status?: string;
}

interface IOrderItemUpdate {
  _id: string;
  quantity?: number;
  unit_price?: number;
  discount_amount?: number;
}

interface IOrderItemAdd {
  product_variant_id: string;
  quantity: number;
  unit_price: number;
  discount_amount?: number;
}

interface IItemsUpdate {
  update?: IOrderItemUpdate[];
  add?: IOrderItemAdd[];
  remove?: string[];
}

interface IUpdateOrderPayload {
  customer?: ICustomerUpdate;
  order?: IOrderUpdate;
  items?: IItemsUpdate;
}

const SHIPPING_KEYS = ["district", "shipping_address"] as const;
const TAG_SOURCE_KEYS = ["order_source", "order_tag", "customer_tag"] as const;
const PRICING_KEYS = [
  "shipping_charge",
  "discount_type",
  "discount_amount",
  "coupon_amount",
  "paid_amount",
  "advance_payment",
  "courier_charge_to_me",
] as const;

/** Permissions this payload needs — one per kind of change it carries. */
function requiredPermissionsFor(payload: IUpdateOrderPayload): PermissionCode[] {
  const required: PermissionCode[] = [];
  const has = (obj: object | undefined, keys: readonly string[]) =>
    !!obj && keys.some((k) => Object.prototype.hasOwnProperty.call(obj, k));

  if (payload.customer && Object.keys(payload.customer).length > 0) {
    required.push(PERMISSIONS.ORDER.EDIT_CUSTOMER_INFO);
  }
  if (has(payload.order, SHIPPING_KEYS)) {
    required.push(PERMISSIONS.ORDER.EDIT_CUSTOMER_INFO);
  }
  if (has(payload.order, TAG_SOURCE_KEYS)) {
    required.push(PERMISSIONS.ORDER.EDIT_TAGS_SOURCE);
  }
  if (has(payload.order, PRICING_KEYS)) {
    required.push(PERMISSIONS.ORDER.EDIT);
  }
  if (payload.order?.order_status) {
    required.push(
      PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS,
      permissionForStatusChange(payload.order.order_status),
    );
  }
  if (payload.items?.update?.length) required.push(PERMISSIONS.ORDER.PRODUCT_EDIT);
  if (payload.items?.add?.length) required.push(PERMISSIONS.ORDER.PRODUCT_ADD);
  if (payload.items?.remove?.length) {
    required.push(PERMISSIONS.ORDER.DELETE_PRODUCT);
  }
  return required;
}

/**
 * Updates an order with customer, order-level, and item-level changes
 * @param orderId - The ID of the order to update
 * @param payload - The update payload containing customer, order, and items updates
 * @returns Promise with success status and updated order data
 */
export const updateOrder = async (
  orderId: string,
  payload: IUpdateOrderPayload,
) => {
  try {
    const headerList = await headers();
    const session = await getServerAuthSession();

    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized",
      } as const;
    }

    if (!orderId) {
      return {
        success: false,
        error: "Missing order ID",
      } as const;
    }

    const missing = await missingPermissions(requiredPermissionsFor(payload));
    if (missing.length > 0) {
      return {
        success: false,
        error: permissionDeniedMessage(missing),
      } as const;
    }

    await connectToDatabase();

    const mongoSession = await mongoose.startSession();
    let resultOrder: any = null;

    try {
      // Run everything inside transaction
      await mongoSession.withTransaction(async () => {
        const order = await OrderModel.findById(orderId).session(mongoSession);
        if (!order) {
          throw new Error("Order not found");
        }

        const previousStatus = order.order_status;

        /* ---------------------------
           1) Update customer (if provided)
           --------------------------- */
        if (payload.customer) {
          const customerUpdate = payload.customer;

          // Try to update linked customer if exists
          if (order.customer) {
            try {
              const customer = await CustomerModel.findById(
                order.customer,
              ).session(mongoSession);

              if (customer) {
                // Fields we allow to be updated from payload.customer
                const allowedCust = [
                  "name",
                  "phone",
                  "alternative_phone",
                  "email",
                  "address",
                  "district",
                  "total_order",
                  "total_completed_order",
                  "date_of_birth",
                ];

                for (const k of allowedCust) {
                  if (Object.prototype.hasOwnProperty.call(customerUpdate, k)) {
                    (customer as any)[k] = (customerUpdate as any)[k];
                  }
                }
                await customer.save({ session: mongoSession });
              }
            } catch (error) {
              console.warn("Could not update linked customer:", error);
              // Continue without failing - customer data might be embedded
            }
          }
        }

        /* ---------------------------
           2) Handle Order Items: remove, update, add
           --------------------------- */
        if (payload.items) {
          const { remove = [], update = [], add = [] } = payload.items;

          // Remove items
          if (Array.isArray(remove) && remove.length) {
            for (const rmId of remove) {
              await OrderItemModel.deleteOne({
                _id: rmId,
                order_id: order._id,
              }).session(mongoSession);
            }
          }

          // Update existing items
          if (Array.isArray(update) && update.length) {
            for (const it of update) {
              if (!it._id) continue;
              const itemDoc = await OrderItemModel.findOne({
                _id: it._id,
                order_id: order._id,
              }).session(mongoSession);

              if (!itemDoc) continue; // Skip silently

              if (typeof it.quantity === "number")
                itemDoc.quantity = it.quantity;
              if (typeof it.unit_price === "number")
                itemDoc.unit_price = it.unit_price;
              if (typeof it.discount_amount === "number")
                itemDoc.discount_amount = it.discount_amount;

              // Recalc item fields
              itemDoc.subtotal = Number(
                (itemDoc.quantity * itemDoc.unit_price).toFixed(2),
              );
              itemDoc.discount_amount = Math.min(
                Number(itemDoc.discount_amount || 0),
                itemDoc.subtotal,
              );
              itemDoc.grand_total = Number(
                Math.max(
                  0,
                  itemDoc.subtotal - (itemDoc.discount_amount || 0),
                ).toFixed(2),
              );

              await itemDoc.save({ session: mongoSession });
            }
          }

          // Add new items
          if (Array.isArray(add) && add.length) {
            for (const newItem of add) {
              const { product_variant_id, quantity, unit_price } = newItem;
              if (!product_variant_id || !quantity || !unit_price) {
                throw new Error(
                  "New items must include product_variant_id, quantity and unit_price",
                );
              }

              const subtotal = Number((quantity * unit_price).toFixed(2));
              const discount_amount = Math.min(
                Number(newItem.discount_amount || 0),
                subtotal,
              );
              const grand_total = Number(
                Math.max(0, subtotal - discount_amount).toFixed(2),
              );

              const created = new OrderItemModel({
                order_id: order._id,
                product_variant_id,
                quantity,
                unit_price,
                subtotal,
                discount_amount,
                grand_total,
                // Added to an order that already existed — this is the sale the
                // order-level cs_sell flag below is about.
                is_cross_sell: true,
              });
              await created.save({ session: mongoSession });
            }

            // Track CS Sell: If new products added, mark as cross-sell
            if (add.length > 0) {
              order.has_additional_products = true;
              order.sale_type = "cs_sell";

              // Calculate additional products amount (new products only)
              const additionalAmount = add.reduce(
                (sum, item) =>
                  sum +
                  Number(item.quantity) * Number(item.unit_price) -
                  Number(item.discount_amount || 0),
                0,
              );
              order.additional_products_amount = Number(
                additionalAmount.toFixed(2),
              );

              // Assign this order to the agent who added the products (for CS
              // tracking). Super admins are never auto-assigned: their edit
              // still sets last_updated_by, but assigned_to stays as it was.
              // Manual assignment (Transfer To) is unaffected.
              const isSuperRole = ["superadmin", "masteradmin"].includes(
                session.user.role,
              );
              if (session.user.id && !isSuperRole) {
                order.assigned_to = new mongoose.Types.ObjectId(
                  session.user.id,
                );
              }
              if (session.user.id) {
                order.last_updated_by = new mongoose.Types.ObjectId(
                  session.user.id,
                );
              }
            }
          }
        }

        /* ---------------------------
           3) Update order-level fields (allowed list)
           --------------------------- */
        if (payload.order && typeof payload.order === "object") {
          const allowedOrderKeys = [
            "district",
            "shipping_address",
            "order_source",
            "order_tag",
            "customer_tag",
            "shipping_charge",
            "discount_type",
            "discount_amount",
            "coupon_amount",
            "paid_amount",
            "advance_payment",
            "courier_charge_to_me",
            "order_status",
          ];

          for (const k of allowedOrderKeys) {
            if (Object.prototype.hasOwnProperty.call(payload.order, k)) {
              (order as any)[k] = (payload.order as any)[k];
            }
          }
        }

        /* ---------------------------
           4) Recalculate order money fields from items + order-level fields
           --------------------------- */
        const items = await OrderItemModel.find({
          order_id: order._id,
        }).session(mongoSession);

        const subtotal = items.reduce(
          (s, it) => s + Number(it.subtotal || 0),
          0,
        );
        order.subtotal = Number(subtotal.toFixed(2));

        // Calculate total discount from all items
        const totalItemDiscounts = items.reduce(
          (total, item) => total + Number(item.discount_amount || 0),
          0,
        );

        // Ensure numeric defaults
        order.coupon_amount = Number(order.coupon_amount || 0);
        order.shipping_charge = Number(order.shipping_charge || 0);
        order.courier_charge_to_me = Number(order.courier_charge_to_me || 0);
        order.paid_amount = Number(order.paid_amount || 0);
        order.advance_payment = Number(order.advance_payment || 0);

        // Update order-level discount_amount to reflect total item discounts
        // If there are no order-level discounts specified in payload, use item discounts
        if (!payload.order?.discount_amount) {
          order.discount_amount = Number(totalItemDiscounts.toFixed(2));
        } else {
          // If order-level discount is explicitly set, use it plus item discounts
          order.discount_amount = Number(
            (
              Number(payload.order.discount_amount) + totalItemDiscounts
            ).toFixed(2),
          );
        }

        // Grand total formula
        const rawGrand =
          subtotal -
          order.discount_amount -
          order.coupon_amount +
          order.shipping_charge +
          order.courier_charge_to_me;
        order.grand_total = Number(Math.max(0, rawGrand).toFixed(2));

        // Due amount = grand_total - paid_amount
        const due = order.grand_total - order.paid_amount;
        order.due_amount = Number(Math.max(0, due).toFixed(2));
        await order.save({ session: mongoSession });

        /* ---------------------------
           5) Sync customer's total_completed_order based on status change
           --------------------------- */
        if (
          payload.order &&
          Object.prototype.hasOwnProperty.call(payload.order, "order_status")
        ) {
          const newStatus = order.order_status;
          const customer = await CustomerModel.findById(order.customer).session(
            mongoSession,
          );

          if (customer) {
            const wasCompleted = COMPLETED_STATUSES.has(previousStatus);
            const nowCompleted = COMPLETED_STATUSES.has(newStatus);

            if (!wasCompleted && nowCompleted) {
              customer.total_completed_order =
                (customer.total_completed_order || 0) + 1;
              await customer.save({ session: mongoSession });
            } else if (wasCompleted && !nowCompleted) {
              customer.total_completed_order = Math.max(
                0,
                (customer.total_completed_order || 0) - 1,
              );
              await customer.save({ session: mongoSession });
            }
          }
        }

        // Load fully populated order to return
        resultOrder = await OrderModel.findById(order._id)
          .populate("items")
          .populate("customer")
          .session(mongoSession);
      }); // End transaction

      // Log user activity
      const req = { headers: headerList };
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Updated order details`,
        metadata: {
          orderId,
          updatedFields: Object.keys(payload),
        },
      });

      // Persist the next birthday task immediately; no cron or environment key
      // is needed. The follow-up read path remains a safety net for old data.
      if (
        payload.customer &&
        Object.prototype.hasOwnProperty.call(
          payload.customer,
          "date_of_birth",
        ) &&
        resultOrder?.customer?._id
      ) {
        await ensureNextBirthdayFollowUpForCustomer(
          resultOrder.customer._id.toString(),
          session.user._id,
        );
      }

      return {
        success: true,
        data: JSON.parse(JSON.stringify(resultOrder)),
        message: "Order updated successfully",
      } as const;
    } catch (error) {
      console.error("Transaction error:", error);
      throw error;
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("Error updating order:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to update order",
    } as const;
  }
};
