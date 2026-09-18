import { z } from "zod";
import { SPIN_REWARD_TYPES } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN & WIN VALIDATION SCHEMAS
// ═══════════════════════════════════════════════════════════════

/**
 * A reward segment definition.
 *
 * Each reward type has one field it cannot work without; validating that
 * here keeps unusable segments (a free-product reward with no product, a
 * 0% percentage reward) off the wheel entirely.
 */
export const rewardInputSchema = z
  .object({
    label: z.string().trim().min(1).max(60),
    reward_type: z.enum(SPIN_REWARD_TYPES),
    discount_percentage: z.number().min(0).max(100).default(0),
    max_discount_amount: z.number().min(0).default(0),
    discount_amount: z.number().min(0).default(0),
    min_order_value: z.number().min(0).default(0),
    product_id: z.string().nullable().optional(),
    free_product_quantity: z.number().int().min(1).default(1),
    probability_weight: z.number().min(0).default(1),
    total_quantity: z.number().int().min(0).nullable().default(null),
    validity_hours: z.number().int().min(0).default(0),
    segment_color: z.string().trim().max(32).optional().or(z.literal("")),
    image_url: z.string().trim().max(500).optional().or(z.literal("")),
    sort_order: z.number().int().min(0).default(0),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.reward_type === "percentage" && data.discount_percentage <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["discount_percentage"],
        message: "Percentage rewards need a discount above 0%",
      });
    }
    if (data.reward_type === "fixed" && data.discount_amount <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["discount_amount"],
        message: "Fixed rewards need an amount above 0",
      });
    }
    if (data.reward_type === "free_product" && !data.product_id) {
      ctx.addIssue({
        code: "custom",
        path: ["product_id"],
        message: "Select the product to give away",
      });
    }
  });

export type RewardInput = z.infer<typeof rewardInputSchema>;
