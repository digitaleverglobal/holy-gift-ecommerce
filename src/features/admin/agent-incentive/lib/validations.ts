import { z } from "zod";

/**
 * Zod schema for Agent Incentive Configuration (CS & TS)
 *
 * Note: Only one target should be set — Target Orders or Target Sales Amount.
 * If Target Orders is provided, it takes priority and Target Sales Amount is ignored.
 */
export const agentConfigSchema = z
  .object({
    config_name: z
      .string()
      .min(1, "Configuration Name is required")
      .max(100, "Configuration Name must be 100 characters or less"),

    target_orders: z.string().optional(),
    target_sales_amount: z.string().optional(),

    incentive_type: z.enum(
      ["percentage", "flat"],
      "Please select an Incentive Type",
    ),

    incentive_value: z
      .string()
      .min(1, "Incentive Value is required")
      .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
        message: "Incentive Value must be greater than 0",
      }),

    shipping_deduction: z
      .string()
      .optional()
      .refine((val) => !val || (!isNaN(Number(val)) && Number(val) >= 0), {
        message: "Shipping Deduction must be 0 or greater",
      }),

    return_limit: z
      .string()
      .optional()
      .refine(
        (val) =>
          !val ||
          (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 100),
        { message: "Return Limit must be between 0 and 100" },
      ),

    penalty_per_parcel: z
      .string()
      .optional()
      .refine((val) => !val || (!isNaN(Number(val)) && Number(val) >= 0), {
        message: "Penalty per Parcel must be 0 or greater",
      }),
  })
  .refine(
    (data) => {
<<<<<<< HEAD
      const hasOrders = data.target_orders && data.target_orders.trim() !== "";
      const hasSales =
        data.target_sales_amount && data.target_sales_amount.trim() !== "";
      return hasOrders || hasSales;
    },
    {
      message:
        "At least one of Target Orders or Target Sales Amount is required",
      path: ["target_orders"],
    },
  )
  .refine(
    (data) => {
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      if (data.target_orders && data.target_orders.trim() !== "") {
        const val = Number(data.target_orders);
        return !isNaN(val) && val > 0 && Number.isInteger(val);
      }
      return true;
    },
    {
      message: "Target Orders must be a positive whole number",
      path: ["target_orders"],
    },
  )
  .refine(
    (data) => {
      if (
        data.target_sales_amount &&
        data.target_sales_amount.trim() !== "" &&
        (!data.target_orders || data.target_orders.trim() === "")
      ) {
        const val = Number(data.target_sales_amount);
        return !isNaN(val) && val > 0;
      }
      return true;
    },
    {
      message: "Target Sales Amount must be greater than 0",
      path: ["target_sales_amount"],
    },
  );

export type AgentConfigFormData = z.infer<typeof agentConfigSchema>;
