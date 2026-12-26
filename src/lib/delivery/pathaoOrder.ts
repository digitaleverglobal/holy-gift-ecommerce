import "server-only";
import { normalizeOptionalPhone } from "@/lib/delivery/steadfastRules";
import {
  formatPathaoPhone,
  PATHAO_DEFAULT_ITEM_WEIGHT,
  PATHAO_DELIVERY_TYPES,
  PATHAO_ITEM_TYPES,
  type PathaoOrderRequest,
} from "./pathao";

interface OrderLike {
  _id: { toString(): string };
  invoice_id?: string | null;
  shipping_address?: string | null;
  district?: string | null;
  thana?: string | null;
  due_amount?: number | null;
  customer?: unknown;
  customer_snapshot?: {
    name?: string | null;
    phone?: string | null;
    shipping_address?: unknown;
    billing_address?: unknown;
  } | null;
}

function field(record: unknown, key: string) {
  return record && typeof record === "object" ? (record as Record<string, unknown>)[key] : undefined;
}

interface ItemLike {
  name: string;
  quantity: number;
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

// WooCommerce/Shopify orders often import with a blank shipping_address; the
// address the customer typed is still in the customer snapshot.
function deliveryAddress(order: OrderLike) {
  const snapshot = order.customer_snapshot;
  const street =
    text(order.shipping_address) ||
    text(field(snapshot?.shipping_address, "address_1")) ||
    text(field(snapshot?.shipping_address, "address1")) ||
    text(field(snapshot?.billing_address, "address_1")) ||
    text(field(snapshot?.billing_address, "address1"));
  // Older imports stored raw state codes such as "BD-13" as the district.
  const area = [text(order.thana), text(order.district)].filter(
    (part) => part && !/^BD-\d+$/i.test(part) && !street.toLowerCase().includes(part.toLowerCase()),
  );
  return [street, ...area].filter(Boolean).join(", ");
}

/** Merchant order ID sent to Pathao; also used to match webhooks back. */
export function pathaoMerchantOrderId(order: OrderLike) {
  return text(order.invoice_id) || order._id.toString();
}

export function buildPathaoOrderRequest(input: {
  order: OrderLike;
  items: ItemLike[];
  storeId: number;
  specialInstruction?: string;
  secondaryPhone?: string;
  itemWeight?: number;
  deliveryType?: number;
  // Pathao location picked on the order page; omitted fields are filled in by
  // Pathao from the address.
  location?: { city_id: number; zone_id: number; area_id?: number | null };
}): PathaoOrderRequest {
  const { order, items } = input;
  const customer = (order.customer || {}) as {
    name?: string;
    phone?: string;
    alternative_phone?: string;
  };
  const quantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const description = items
    .map((item) => `${item.name} (${item.quantity}x)`)
    .join(", ")
    .slice(0, 250);
  // Optional field: send only a well-formed 11-digit number
  const secondaryPhone = normalizeOptionalPhone(
    input.secondaryPhone || customer.alternative_phone,
    formatPathaoPhone,
  );

  const request: PathaoOrderRequest = {
    store_id: input.storeId,
    merchant_order_id: pathaoMerchantOrderId(order),
    recipient_name: text(customer.name) || text(order.customer_snapshot?.name),
    recipient_phone: formatPathaoPhone(customer.phone || order.customer_snapshot?.phone),
    recipient_address: deliveryAddress(order).slice(0, 220),
    delivery_type: input.deliveryType || PATHAO_DELIVERY_TYPES.normal,
    item_type: PATHAO_ITEM_TYPES.parcel,
    item_quantity: Math.max(1, quantity),
    item_weight: input.itemWeight || PATHAO_DEFAULT_ITEM_WEIGHT,
    amount_to_collect: Math.max(0, Math.round(Number(order.due_amount) || 0)),
  };
  if (secondaryPhone && secondaryPhone !== request.recipient_phone) {
    request.recipient_secondary_phone = secondaryPhone;
  }
  if (input.location) {
    request.recipient_city = input.location.city_id;
    request.recipient_zone = input.location.zone_id;
    if (input.location.area_id) request.recipient_area = input.location.area_id;
  }
  if (description) request.item_description = description;
  if (input.specialInstruction?.trim()) {
    request.special_instruction = input.specialInstruction.trim().slice(0, 500);
  }
  return request;
}
