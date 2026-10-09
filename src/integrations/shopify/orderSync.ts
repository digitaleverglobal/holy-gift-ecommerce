import "server-only";
import mongoose from "mongoose";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { ShopifyVariantModel } from "@/features/admin/integrations/schema/channelCatalog.schema";
import { ShopifyProductMappingModel } from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ExternalCustomerIdentityModel } from "@/features/admin/integrations/schema/externalCustomerIdentity.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import {
  OrderItemModel,
  OrderModel,
} from "@/features/admin/orders/schema/orderSchema";
import { stableJsonHash } from "@/integrations/core/hash";
import { resolveOrderDistrict } from "@/lib/location/detectDistrict";
import type { ShopifyOrder, ShopifyOrderLineItem } from "./types";

const MUTABLE_STATUSES = new Set(["pending", "not_responding", "hold"]);

function numberValue(value?: string | number | null) {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function dateValue(value?: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function stringField(
  record: Record<string, unknown> | null | undefined,
  key: string,
) {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeBangladeshPhone(value?: string | null) {
  if (!value) return undefined;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) digits = `88${digits}`;
  else if (digits.startsWith("1") && digits.length === 10)
    digits = `880${digits}`;
  if (!/^8801\d{9}$/.test(digits)) return undefined;
  return `+${digits}`;
}

function addressName(address?: Record<string, unknown> | null) {
  return [stringField(address, "first_name"), stringField(address, "last_name")]
    .filter(Boolean)
    .join(" ");
}

function addressText(address?: Record<string, unknown> | null) {
  return ["address1", "address2", "city", "province", "zip", "country"]
    .map((key) => stringField(address, key))
    .filter(Boolean)
    .join(", ");
}

function customerSnapshot(order: ShopifyOrder) {
  const shipping = order.shipping_address || null;
  const billing = order.billing_address || null;
  const customerName = [order.customer?.first_name, order.customer?.last_name]
    .filter(Boolean)
    .join(" ");
  return {
    external_customer_id: order.customer?.id
      ? String(order.customer.id)
      : undefined,
    name:
      addressName(shipping) ||
      customerName ||
      addressName(billing) ||
      undefined,
    phone:
      stringField(shipping, "phone") ||
      order.phone ||
      stringField(billing, "phone") ||
      order.customer?.phone ||
      undefined,
    email: order.email || order.customer?.email || undefined,
    billing_address: billing || undefined,
    shipping_address: shipping || billing || undefined,
  };
}

async function resolveCustomer(connectedStoreId: string, order: ShopifyOrder) {
  const snapshot = customerSnapshot(order);
  if (order.customer?.id) {
    const identity = await ExternalCustomerIdentityModel.findOne({
      connected_store_id: connectedStoreId,
      external_customer_id: String(order.customer.id),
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
  line: ShopifyOrderLineItem,
  connectedStoreId: mongoose.Types.ObjectId,
) {
  const externalVariantId = line.variant_id
    ? String(line.variant_id)
    : undefined;
  const channelVariant = externalVariantId
    ? await ShopifyVariantModel.findOne({
        connected_store_id: connectedStoreId,
        external_variant_id: externalVariantId,
        archived_at: null,
      }).select("_id images")
    : null;
  const mapping = channelVariant
    ? await ShopifyProductMappingModel.findOne({
        connected_store_id: connectedStoreId,
        shopify_variant_id: channelVariant._id,
      })
    : null;
  const mapped =
    mapping?.mapping_status === "mapped" && mapping.product_variant_id;
  const quantity = Math.max(1, Number(line.quantity || 1));
  const unitPrice = numberValue(line.price);
  const subtotal = unitPrice * quantity;
  const discount = numberValue(line.total_discount);
  const totalTax = (line.tax_lines || []).reduce(
    (sum, tax) => sum + numberValue(tax.price),
    0,
  );
  const image = Array.isArray(channelVariant?.images)
    ? (channelVariant.images[0] as { src?: string } | undefined)?.src
    : undefined;
  return {
    external_line_item_id: String(line.id),
    external_product_id: line.product_id ? String(line.product_id) : undefined,
    external_variation_id: externalVariantId,
    external_item_key: externalVariantId
      ? `variant:${externalVariantId}`
      : `line:${line.id}`,
    shopify_variant_id: channelVariant?._id || null,
    product_variant_id: mapped ? mapping.product_variant_id : null,
    mapping_status: mapped
      ? "mapped"
      : mapping?.mapping_status === "conflict"
        ? "conflict"
        : "unmapped",
    product_title_snapshot: line.title || line.name || "Shopify item",
    variant_title_snapshot: line.variant_title || undefined,
    sku_snapshot: line.sku || mapping?.external_sku,
    selected_attributes_snapshot: line.properties || [],
    image_snapshot: image,
    quantity,
    unit_price: unitPrice,
    subtotal,
    subtotal_tax: totalTax,
    discount_type: discount > 0 ? ("amount" as const) : ("none" as const),
    discount_amount: discount,
    grand_total: Math.max(0, subtotal - discount + totalTax),
    total_tax: totalTax,
  };
}

function shopifyStatus(order: ShopifyOrder) {
  if (order.cancelled_at) return "cancelled";
  if (order.closed_at) return "closed";
  return "open";
}

export async function importShopifyOrder(
  connectedStoreId: string,
  order: ShopifyOrder,
) {
  const store = await ConnectedStoreModel.findOne({
    _id: connectedStoreId,
    platform: "shopify",
  });
  if (!store) throw new Error("Connected Shopify store not found");
  if (!order.id) throw new Error("Shopify order has no ID");
  const externalCreatedAt = dateValue(order.created_at);
  if (
    store.connected_at &&
    (!externalCreatedAt || externalCreatedAt < store.connected_at)
  ) {
    return null;
  }
  const currency = (order.currency || store.currency || "").toUpperCase();
  if (currency !== "BDT") throw new Error("unsupported_currency");
  const externalUpdatedAt = dateValue(order.updated_at) || new Date();
  const payloadHash = stableJsonHash(order);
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
    current?.external_updated_at?.getTime() === externalUpdatedAt.getTime() &&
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
  const snapshot = customerSnapshot(order);
  const internalCustomerId = await resolveCustomer(connectedStoreId, order);
  const invalidFulfillmentState =
    Boolean(order.cancelled_at) ||
    ["voided", "refunded"].includes(order.financial_status || "");
  const invalidDelivery =
    !normalizeBangladeshPhone(snapshot.phone) ||
    !addressText(order.shipping_address || order.billing_address);
  const expectedFulfillmentEcho =
    ["processing", "succeeded"].includes(
      current?.outbound_fulfillment_status || "",
    ) &&
    order.fulfillment_status === "fulfilled";
  const conflict =
    !mayUpdateOperationalData &&
    current?.external_payload_hash !== payloadHash &&
    !expectedFulfillmentEcho;
  const needsReview =
    conflict || hasUnmapped || invalidFulfillmentState || invalidDelivery;
  const refundedTotal = (order.refunds || []).reduce(
    (sum, refund) =>
      sum +
      (refund.transactions || []).reduce(
        (transactionSum, transaction) =>
          transactionSum +
          (transaction.status && transaction.status !== "success"
            ? 0
            : numberValue(transaction.amount)),
        0,
      ),
    0,
  );
  const grandTotal = numberValue(order.total_price);
  const financialStatus = order.financial_status || "pending";
  const fullyPaid = ["paid", "partially_refunded", "refunded"].includes(
    financialStatus,
  );
  const partiallyPaid = financialStatus === "partially_paid";
  const outstanding = numberValue(order.total_outstanding);
  const paidAmount = fullyPaid
    ? Math.max(0, grandTotal - refundedTotal)
    : partiallyPaid
      ? Math.max(0, grandTotal - outstanding)
      : 0;
  const mongoSession = await mongoose.startSession();
  let savedOrderId: mongoose.Types.ObjectId | undefined;
  try {
    await mongoSession.withTransaction(async () => {
      if (order.customer?.id) {
        await ExternalCustomerIdentityModel.findOneAndUpdate(
          {
            connected_store_id: store._id,
            external_customer_id: String(order.customer.id),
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
        source_channel: "shopify" as const,
        connected_store_id: store._id,
        source_store_name_snapshot: store.display_name,
        external_order_id: String(order.id),
        external_order_number:
          order.name || String(order.order_number || order.id),
        external_order_url: `${store.normalized_url}/admin/orders/${order.id}`,
        shopify_status: shopifyStatus(order),
        shopify_financial_status: financialStatus,
        shopify_fulfillment_status: order.fulfillment_status || "unfulfilled",
        external_created_at: externalCreatedAt,
        external_updated_at: externalUpdatedAt,
        external_payload_hash: payloadHash,
        currency,
        external_payment_method_id: order.gateway,
        external_payment_method_title:
          order.payment_gateway_names?.join(", ") || order.gateway,
        imported_at: current?.imported_at || new Date(),
        last_synced_at: new Date(),
        last_change_origin: "shopify_webhook" as const,
        sync_status: needsReview ? "needs_review" : "synced",
        sync_conflict_reason: conflict
          ? "Shopify changed the order after the central operational freeze boundary"
          : hasUnmapped
            ? "One or more Shopify items are not mapped to an internal variant"
            : invalidFulfillmentState
              ? `Shopify order is ${shopifyStatus(order)} with financial status ${financialStatus}`
              : invalidDelivery
                ? "Shopify order has an invalid Bangladesh phone number or shipping address"
                : undefined,
      };
      const shippingAddress = order.shipping_address || order.billing_address;
      const mutableSet = mayUpdateOperationalData
        ? {
            customer: internalCustomerId,
            customer_snapshot: snapshot,
            shipping_address: addressText(shippingAddress),
            district: resolveOrderDistrict({
              addressParts: [
                stringField(shippingAddress, "address1"),
                stringField(shippingAddress, "address2"),
                stringField(shippingAddress, "city"),
                stringField(shippingAddress, "province"),
              ],
              stateCode: stringField(shippingAddress, "province_code"),
            }),
            thana: stringField(shippingAddress, "city") || "",
            order_type: "online" as const,
            order_status: isNew ? "pending" : current.order_status,
            payment_method: null,
            payment_status:
              financialStatus === "refunded"
                ? "refunded"
                : fullyPaid
                  ? "paid"
                  : partiallyPaid
                    ? "partial"
                    : "unpaid",
            shipping_charge: numberValue(
              order.total_shipping_price_set?.shop_money?.amount,
            ),
            subtotal: numberValue(order.subtotal_price),
            discount_type:
              numberValue(order.total_discounts) > 0
                ? ("amount" as const)
                : ("none" as const),
            discount_amount: numberValue(order.total_discounts),
            grand_total: grandTotal,
            original_subtotal: numberValue(order.subtotal_price),
            advance_payment: paidAmount,
            paid_amount: paidAmount,
            due_amount: fullyPaid
              ? 0
              : partiallyPaid
                ? outstanding
                : grandTotal,
            total_tax: numberValue(order.total_tax),
            shipping_tax: 0,
            fee_total: 0,
            refunded_total: refundedTotal,
            notes: order.note || undefined,
          }
        : {};
      const orderDocument = await OrderModel.findOneAndUpdate(
        { connected_store_id: store._id, external_order_id: String(order.id) },
        {
          $set: { ...alwaysSet, ...mutableSet },
          $setOnInsert: {
            invoice_id: `SH-${store._id.toString().slice(-6).toUpperCase()}-${order.order_number || order.id}`,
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
  if (!savedOrderId) throw new Error("Shopify order import did not commit");
  await ConnectedStoreModel.updateOne(
    { _id: store._id },
    { $set: { order_last_sync_at: new Date() } },
  );
  return OrderModel.findById(savedOrderId);
}
