import { z } from "zod";
import {
  ACTS_AS_CATEGORIES,
  BLOCKED_ACTS_AS_FOR_CUSTOM,
} from "@/features/admin/orders/constants/order-constants";

/**
 * Slug rules: lowercase snake_case, stored on orders, immutable after create.
 * Generated server-side from the name — never accepted from the client.
 */
export const ORDER_STATUS_SLUG_REGEX = /^[a-z0-9]+(_[a-z0-9]+)*$/;

export const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const actsAsForCustom = z
  .enum(ACTS_AS_CATEGORIES)
  .refine((value) => !BLOCKED_ACTS_AS_FOR_CUSTOM.includes(value), {
    message:
      "This behavior is reserved for the automated courier flow (in_courier) and cannot be used for custom statuses — it protects stock logic from double-execution.",
  });

export const CreateOrderStatusSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Status name is required")
    .max(50, "Name cannot exceed 50 characters"),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Color must be a valid hex value")
    .default("#6B7280"),
  icon: z.string().trim().max(8, "Icon can be at most 8 characters").optional(),
  acts_as: actsAsForCustom,
  available_from: z.array(z.string().min(1)).max(100).default([]),
  transitions_to: z.array(z.string().min(1)).max(100).default([]),
  sort_order: z.number().int().min(0).max(9999).default(100),
  is_active: z.boolean().default(true),
});

/** slug / is_system / usage_count are server-managed and never updatable */
export const UpdateOrderStatusSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Status name is required")
    .max(50, "Name cannot exceed 50 characters")
    .optional(),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Color must be a valid hex value")
    .optional(),
  icon: z.string().trim().max(8, "Icon can be at most 8 characters").optional(),
  acts_as: actsAsForCustom.optional(),
  available_from: z.array(z.string().min(1)).max(100).optional(),
  transitions_to: z.array(z.string().min(1)).max(100).optional(),
  sort_order: z.number().int().min(0).max(9999).optional(),
  is_active: z.boolean().optional(),
});

export type CreateOrderStatusInput = z.infer<typeof CreateOrderStatusSchema>;
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusSchema>;
