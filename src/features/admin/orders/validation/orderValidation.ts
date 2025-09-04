// src/features/orders/validation/order.zod.ts
import { z } from "zod";
import {
  COURIERS,
  DISCOUNT_TYPES,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "../types/orderType";

// Basic ObjectId pattern
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

const email = z.string().email("Invalid email").optional().or(z.literal(""));

export const OrderItemInputSchema = z.object({
  product_variant_id: objectId,
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  unit_price: z.number().int().min(0, "Unit price must be >= 0"),
  subtotal: z.number().int().min(0).optional(),
  discount_type: z.enum(DISCOUNT_TYPES).default("none").optional(),
  discount_amount: z.number().int().min(0).default(0).optional(),
  grand_total: z.number().int().min(0).optional(),
});

export type OrderItemInput = z.infer<typeof OrderItemInputSchema>;

export const OrderBaseSchema = z.object({
  // customer
  phone: z.string().min(6).max(25).optional(),
  name: z.string().min(1).max(120).optional(),
  email,
  address: z.string().max(500).optional(),
  district: z.string().max(120).optional(),
  user_ip: z.string().optional(),

  // classification
  order_source: z.enum(ORDER_SOURCES).default("website").optional(),
  order_tag: z.string().max(64).nullable().optional(),
  customer_tag: z.string().max(64).nullable().optional(),

  // status & payment
  order_status: z.enum(ORDER_STATUSES),
  payment_method: z.enum(PAYMENT_METHODS),
  payment_status: z.enum(PAYMENT_STATUSES).default("unpaid").optional(),

  // notes & refs
  attachment: z.string().url().nullable().optional(),
  order_note: z.string().max(2000).nullable().optional(),
  staff_note: z.string().max(2000).nullable().optional(),
  packaging_note: z.string().max(2000).nullable().optional(),
  customer_note: z.string().max(2000).nullable().optional(),
  reference_no: z.string().max(64).nullable().optional(),
  invoice_id: z.string().max(64).nullable().optional(),

  // assignment & courier
  courier_submitted_at: z.coerce.date().nullable().optional(),
  assigned_to: objectId.nullable().optional(),
  assign_by: objectId.nullable().optional(),
  assigned_at: z.coerce.date().nullable().optional(),

  courier: z
    .enum([...COURIERS, "others"] as const)
    .default("others")
    .optional(),
  courier_inv_id: z.string().max(64).nullable().optional(),
  courier_status: z.string().max(64).nullable().optional(),

  // money
  shipping_charge: z.number().int().min(0).default(0).optional(),
  subtotal: z.number().int().min(0),
  discount_type: z.enum(DISCOUNT_TYPES).default("none").optional(),
  discount_amount: z.number().int().min(0).default(0).optional(),
  grand_total: z.number().int().min(0),

  advance_payment: z.number().int().min(0).default(0).optional(),
  due_amount: z.number().int().min(0).default(0).optional(),
  courier_charge_to_me: z.number().int().min(0).default(0).optional(),

  // coupon & audit
  coupon_id: objectId.nullable().optional(),
  coupon_amount: z.number().int().min(0).default(0).optional(),
  created_by: objectId.nullable().optional(),
});

export const OrderCreateSchema = OrderBaseSchema.extend({
  // Accept items alongside order creation
  items: z
    .array(OrderItemInputSchema)
    .min(1, "Order must include at least one item"),
}).superRefine((data, ctx) => {
  // Grand total sanity check (soft validation)
  const sumItems = data.items.reduce((acc, it) => {
    const subtotal = it.subtotal ?? it.quantity * it.unit_price;
    const discount = it.discount_type === "none" ? 0 : it.discount_amount ?? 0;
    const grand = it.grand_total ?? Math.max(0, subtotal - discount);
    return acc + grand;
  }, 0);

  const expectedOrderGrand =
    (data.subtotal || 0) -
    (data.discount_amount || 0) +
    (data.shipping_charge || 0);

  if (data.grand_total !== expectedOrderGrand) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["grand_total"],
      message: `grand_total must equal subtotal - discount_amount + shipping_charge (${expectedOrderGrand})`,
    });
  }

  // Optional: compare order grand vs items total
  if (
    sumItems > 0 &&
    Math.abs(sumItems - (data.subtotal - (data.discount_amount || 0))) > 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["items"],
      message: "Sum of item totals should align with order subtotal/discount.",
    });
  }

  // due = grand - advance (non-negative)
  const computedDue = Math.max(
    0,
    data.grand_total - (data.advance_payment ?? 0)
  );
  if ((data.due_amount ?? computedDue) !== computedDue) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["due_amount"],
      message: `due_amount must equal grand_total - advance_payment (${computedDue})`,
    });
  }
});

export type OrderCreateInput = z.infer<typeof OrderCreateSchema>;
