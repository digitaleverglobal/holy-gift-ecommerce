import { z } from "zod";
import {
  COURIERS,
  DISCOUNT_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "../types/orderType";

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

const email = z.string().email("Invalid email").optional().or(z.literal(""));

// ----- ORDER ITEM -----
export const OrderItemInputSchema = z.object({
  product_variant_id: objectId,
  quantity: z.number().int().min(1),
  unit_price: z.number().int().min(0),
  subtotal: z.number().int().min(0).optional(),
  discount_type: z.enum(DISCOUNT_TYPES).default("none").optional(),
  discount_amount: z.number().int().min(0).default(0).optional(),
  grand_total: z.number().int().min(0).optional(),
});
export type OrderItemInput = z.infer<typeof OrderItemInputSchema>;

// ----- ORDER -----
export const OrderBaseSchema = z.object({
  phone: z.string().min(6).max(25).optional(),
  name: z.string().max(120).optional(),
  email,
  address: z.string().max(500).optional(),
  shipping_address: z.string().max(500),
  district: z.string().max(120).optional(),
  user_ip: z.string().optional(),

  // classification (FK ids)
  order_source: objectId.nullable().optional(),
  order_tag: objectId.nullable().optional(),
  customer_tag: objectId.nullable().optional(),

  order_status: z.string().min(1), // free text
  payment_method: objectId.optional(),
  payment_status: z.enum(PAYMENT_STATUSES).default("unpaid").optional(),

  attachment: z.string().url().nullable().optional(),
  order_note: z.string().max(2000).nullable().optional(),
  staff_note: z.string().max(2000).nullable().optional(),
  packaging_note: z.string().max(2000).nullable().optional(),
  customer_note: z.string().max(2000).nullable().optional(),
  reference_no: z.string().max(64).nullable().optional(),
  invoice_id: z.string().max(64).nullable().optional(),

  courier_submitted_at: z.coerce.date().nullable().optional(),
  assigned_to: objectId.nullable().optional(),
  assign_by: objectId.nullable().optional(),
  assigned_at: z.coerce.date().nullable().optional(),

  courier: z
    .enum([...COURIERS, "others"])
    .default("others")
    .optional(),
  courier_inv_id: z.string().max(64).nullable().optional(),
  courier_status: z.string().max(64).nullable().optional(),

  shipping_charge: z.number().int().min(0).default(0).optional(),
  subtotal: z.number().int().min(0),
  discount_type: z.enum(DISCOUNT_TYPES).default("none").optional(),
  discount_amount: z.number().int().min(0).default(0).optional(),
  grand_total: z.number().int().min(0),

  advance_payment: z.number().int().min(0).default(0).optional(),
  due_amount: z.number().int().min(0).default(0).optional(),
  courier_charge_to_me: z.number().int().min(0).default(0).optional(),

  coupon_id: objectId.nullable().optional(),
  coupon_amount: z.number().int().min(0).default(0).optional(),
  created_by: objectId.nullable().optional(),
});

// ----- CREATE ORDER -----
export const OrderCreateSchema = OrderBaseSchema.extend({
  items: z.array(OrderItemInputSchema).min(1),
}).superRefine((data, ctx) => {
  const expectedGrand =
    (data.subtotal || 0) -
    (data.discount_amount || 0) +
    (data.shipping_charge || 0) +
    (data.courier_charge_to_me || 0);

  if (data.grand_total !== expectedGrand) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["grand_total"],
      message: `grand_total must equal subtotal - discount_amount + shipping_charge + courier_charge_to_me (${expectedGrand})`,
    });
  }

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
