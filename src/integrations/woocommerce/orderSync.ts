import "server-only";
import mongoose from "mongoose";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import {
  WooCommerceProductModel,
  WooCommerceVariationModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import { WooCommerceProductMappingModel } from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ExternalCustomerIdentityModel } from "@/features/admin/integrations/schema/externalCustomerIdentity.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import {
  OrderItemModel,
  OrderModel,
} from "@/features/admin/orders/schema/orderSchema";
import { stableJsonHash } from "@/integrations/core/hash";
import { resolveOrderDistrict } from "@/lib/location/detectDistrict";
import type { WooOrder, WooOrderLineItem } from "./types";

const MUTABLE_STATUSES = new Set(["pending", "not_responding", "hold"]);

function numberValue(value: string | number | undefined | null): number {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function dateValue(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const iso = /z$/i.test(value) ? value : `${value}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function stringField(record: Record<string, unknown> | undefined, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeBangladeshPhone(value?: string): string | undefined {
  if (!value) return undefined;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) digits = `88${digits}`;
  else if (digits.startsWith("1") && digits.length === 10)
    digits = `880${digits}`;
  if (!/^8801\d{9}$/.test(digits)) return undefined;
  return `+${digits}`;
}

function orderCustomerSnapshot(order: WooOrder) {
  const billing = order.billing || {};
  const shipping = order.shipping || {};
  const firstName = stringField(billing, "first_name");
  const lastName = stringField(billing, "last_name");
  return {
    external_customer_id: order.customer_id
      ? String(order.customer_id)
      : undefined,
    name: [firstName, lastName].filter(Boolean).join(" ") || undefined,
    phone: stringField(billing, "phone"),
    email: stringField(billing, "email"),
    billing_address: billing,
    shipping_address: Object.keys(shipping).length ? shipping : billing,
  };
}

// Woo always sends a shipping block, blank when the customer only filled
// billing, so pick it only when it actually holds an address.
function orderDistrict(order: WooOrder) {
  const address = stringField(order.shipping, "address_1")
    ? order.shipping
    : order.billing;
  return resolveOrderDistrict({
    addressParts: [
      stringField(address, "address_1"),
      stringField(address, "address_2"),
      stringField(address, "city"),
    ],
    stateCode: stringField(address, "state"),
  });
}

function addressText(address: Record<string, unknown>) {
  return ["address_1", "address_2", "city", "state", "postcode", "country"]
    .map((key) => stringField(address, key))
    .filter(Boolean)
    .join(", ");
}

async function resolveInternalCustomer(
  connectedStoreId: mongoose.Types.ObjectId,
  order: WooOrder,
) {
  const snapshot = orderCustomerSnapshot(order);
  if (order.customer_id && order.customer_id > 0) {
    const identity = await ExternalCustomerIdentityModel.findOne({
      connected_store_id: connectedStoreId,
      external_customer_id: String(order.customer_id),
    });
    if (identity?.customer_id) return identity.customer_id;
  }
  const phone = normalizeBangladeshPhone(snapshot.phone);
  if (!phone) return null;
  const customer = await CustomerModel.findOne({
    phone: { $in: [phone, phone.slice(1)] },
  }).select("_id");
  return customer?._id || null;
}

async function resolveLine(
  line: WooOrderLineItem,
  storeId: mongoose.Types.ObjectId,
) {
  const externalItemKey = line.variation_id
    ? `variation:${line.variation_id}`
    : `product:${line.product_id}`;
  const channelVariant = await WooCommerceVariationModel.findOne({
    connected_store_id: storeId,
    external_item_key: externalItemKey,
    archived_at: null,
  }).select("_id images attributes");
  const mapping = channelVariant
    ? await WooCommerceProductMappingModel.findOne({
        connected_store_id: storeId,
        woocommerce_variation_id: channelVariant._id,
      })
    : null;
  const mapped =
    mapping?.mapping_status === "mapped" && mapping.product_variant_id;
  const quantity = Math.max(1, Number(line.quantity || 1));
  const subtotal = numberValue(line.subtotal);
  const total = numberValue(line.total);
  const unitPrice =
    numberValue(line.price) || total / quantity || subtotal / quantity;
  return {
    external_line_item_id: String(line.id),
    external_product_id: line.product_id ? String(line.product_id) : undefined,
    external_variation_id: line.variation_id
      ? String(line.variation_id)
      : undefined,
    external_item_key: externalItemKey,
    woocommerce_variation_id: channelVariant?._id || null,
    product_variant_id: mapped ? mapping.product_variant_id : null,
    mapping_status: mapped
      ? "mapped"
      : mapping?.mapping_status === "conflict"
        ? "conflict"
        : "unmapped",
    product_title_snapshot: line.name || "WooCommerce item",
    sku_snapshot: line.sku || mapping?.external_sku,
    selected_attributes_snapshot: line.meta_data || [],
    image_snapshot: line.image?.src,
    quantity,
    unit_price: unitPrice,
    subtotal,
    subtotal_tax: numberValue(line.subtotal_tax),
    discount_type: "amount" as const,
    discount_amount: Math.max(0, subtotal - total),
    grand_total: total,
    total_tax: numberValue(line.total_tax),
  };
}

/**
 * Woo product ids on the order that are not active in our synced catalog.
 * Such orders are skipped (webhook and backfill alike) rather than imported
 * with unmapped lines.
 */
export async function inactiveOrderProductIds(
  connectedStoreId: string,
  order: WooOrder,
) {
  const productIds = [
    ...new Set(
      (order.line_items || [])
        .map((item) => Number(item.product_id))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
        .map(String),
    ),
  ];
  if (!productIds.length) return ["missing-product-reference"];

  const activeProducts = await WooCommerceProductModel.find({
    connected_store_id: connectedStoreId,
    external_product_id: { $in: productIds },
    archived_at: null,
    is_active: { $ne: false },
  }).distinct("external_product_id");
  const activeSet = new Set(activeProducts.map(String));
  return productIds.filter((id) => !activeSet.has(id));
}

export async function importWooOrder(
  connectedStoreId: string,
  order: WooOrder,
) {
  const store = await ConnectedStoreModel.findById(connectedStoreId);
  if (!store) throw new Error("Connected store not found");
  if (!order.id) throw new Error("WooCommerce order has no ID");
  const externalCreatedAt = dateValue(order.date_created_gmt);
  if (
    store.connected_at &&
    (!externalCreatedAt || externalCreatedAt < store.connected_at)
  ) {
    return null;
  }
  const currency = (order.currency || store.currency || "").toUpperCase();
  if (currency !== "BDT") {
    await ConnectedStoreModel.updateOne(
      { _id: store._id },
      {
        $set: {
          status: "sync_error",
          last_error_code: "unsupported_currency",
          last_error_message: `WooCommerce order ${order.id} uses ${currency || "an unknown currency"}; only BDT is enabled`,
        },
      },
    );
    throw new Error("unsupported_currency");
  }

  const payloadHash = stableJsonHash(order);
  const externalUpdatedAt = dateValue(order.date_modified_gmt) || new Date();
  const current = await OrderModel.findOne({
    connected_store_id: store._id,
    external_order_id: String(order.id),
  });
  if (
    current?.external_updated_at &&
    current.external_updated_at > externalUpdatedAt
  ) {
    return current;
  }
  if (
    current?.external_updated_at &&
    current.external_updated_at.getTime() === externalUpdatedAt.getTime() &&
    current.external_payload_hash === payloadHash
  ) {
    return current;
  }

  const lineItems = await Promise.all(
    (order.line_items || []).map((line) => resolveLine(line, store._id)),
  );
  const hasUnmapped = lineItems.some(
    (line) => line.mapping_status !== "mapped",
  );
  const isNew = !current;
  const mayUpdateOperationalData =
    isNew || MUTABLE_STATUSES.has(current.order_status);
  const snapshot = orderCustomerSnapshot(order);
  const internalCustomerId = await resolveInternalCustomer(store._id, order);
  const paid = Boolean(order.date_paid_gmt);
  const refundedTotal = (order.refunds || []).reduce(
    (sum, refund) => sum + Math.abs(numberValue(refund.total)),
    0,
  );
  const grandTotal = numberValue(order.total);
  const subtotal = lineItems.reduce((sum, item) => sum + item.subtotal, 0);
  const feeTotal = (order.fee_lines || []).reduce(
    (sum, fee) => sum + numberValue(fee.total),
    0,
  );
  const expectedFulfillmentEcho =
    ["processing", "succeeded"].includes(
      current?.outbound_fulfillment_status || "",
    ) &&
    order.status === "completed";
  const conflict =
    !mayUpdateOperationalData &&
    current?.external_payload_hash !== payloadHash &&
    !expectedFulfillmentEcho;

  const mongoSession = await mongoose.startSession();
  let savedOrderId: mongoose.Types.ObjectId | undefined;
  try {
    await mongoSession.withTransaction(async () => {
      if (order.customer_id && order.customer_id > 0) {
        await ExternalCustomerIdentityModel.findOneAndUpdate(
          {
            connected_store_id: store._id,
            external_customer_id: String(order.customer_id),
          },
          {
            $set: {
              customer_id: internalCustomerId || undefined,
              external_email: snapshot.email,
              external_phone: snapshot.phone,
              last_seen_at: new Date(),
            },
          },
          { upsert: true, session: mongoSession, setDefaultsOnInsert: true },
        );
      }

      const alwaysSet = {
        source_channel: "woocommerce" as const,
        connected_store_id: store._id,
        source_store_name_snapshot: store.display_name,
        external_order_id: String(order.id),
        external_order_number: order.number || String(order.id),
        woo_status: order.status || "unknown",
        external_created_at: externalCreatedAt,
        external_updated_at: externalUpdatedAt,
        external_payload_hash: payloadHash,
        currency,
        external_payment_method_id: order.payment_method,
        external_payment_method_title: order.payment_method_title,
        external_transaction_id: order.transaction_id,
        external_date_paid: dateValue(order.date_paid_gmt),
        imported_at: current?.imported_at || new Date(),
        last_synced_at: new Date(),
        last_change_origin: "woocommerce_webhook" as const,
        sync_status: conflict || hasUnmapped ? "needs_review" : "synced",
        sync_conflict_reason: conflict
          ? "WooCommerce changed the order after the central operational freeze boundary"
          : hasUnmapped
            ? "One or more WooCommerce items are not mapped to an internal variant"
            : undefined,
      };
      const mutableSet = mayUpdateOperationalData
        ? {
            customer: internalCustomerId,
            customer_snapshot: snapshot,
            shipping_address: addressText(
              (Object.keys(order.shipping || {}).length
                ? order.shipping
                : order.billing) || {},
            ),
            district: orderDistrict(order),
            thana:
              stringField(order.shipping, "city") ||
              stringField(order.billing, "city") ||
              "",
            order_type: "online" as const,
            // Every channel enters the same Holy Gift lifecycle. Woo's status
            // is retained independently in woo_status and must never skip the
            // central pending/review step.
            order_status: isNew ? "pending" : current.order_status,
            payment_method: null,
            payment_status:
              order.status === "refunded"
                ? "refunded"
                : paid
                  ? "paid"
                  : "unpaid",
            shipping_charge: numberValue(order.shipping_total),
            subtotal,
            discount_type: "amount" as const,
            discount_amount: numberValue(order.discount_total),
            grand_total: grandTotal,
            original_subtotal: subtotal,
            advance_payment: paid ? grandTotal : 0,
            paid_amount: paid ? Math.max(0, grandTotal - refundedTotal) : 0,
            due_amount: paid ? 0 : grandTotal,
            total_tax: numberValue(order.total_tax),
            shipping_tax: numberValue(order.shipping_tax),
            fee_total: feeTotal,
            refunded_total: refundedTotal,
          }
        : {};
      const orderDocument = await OrderModel.findOneAndUpdate(
        {
          connected_store_id: store._id,
          external_order_id: String(order.id),
        },
        {
          $set: { ...alwaysSet, ...mutableSet },
          $setOnInsert: {
            invoice_id: `WC-${store._id.toString().slice(-6).toUpperCase()}-${order.number || order.id}`,
            order_status_added_at: externalCreatedAt || new Date(),
          },
        },
        {
          upsert: true,
          new: true,
          session: mongoSession,
          setDefaultsOnInsert: true,
        },
      );
      savedOrderId = orderDocument._id;

      if (mayUpdateOperationalData) {
        for (const item of lineItems) {
          await OrderItemModel.findOneAndUpdate(
            {
              order_id: orderDocument._id,
              external_line_item_id: item.external_line_item_id,
            },
            { $set: { ...item, order_id: orderDocument._id, currency } },
            { upsert: true, session: mongoSession, setDefaultsOnInsert: true },
          );
        }
        await OrderItemModel.deleteMany(
          {
            order_id: orderDocument._id,
            external_line_item_id: {
              $nin: lineItems.map((item) => item.external_line_item_id),
            },
          },
          { session: mongoSession },
        );
      }
    });
  } finally {
    await mongoSession.endSession();
  }

  if (!savedOrderId) throw new Error("WooCommerce order import did not commit");
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { order_last_sync_at: new Date() } },
  );
  return OrderModel.findById(savedOrderId);
}
