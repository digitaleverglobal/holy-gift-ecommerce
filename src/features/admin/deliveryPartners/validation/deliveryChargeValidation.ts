import { z } from "zod";

export const DeliveryChargeSchema = z.object({
  location: z.enum(["inside_dhaka", "outside_dhaka"], {
    error: "Location is required",
  }),
  amount: z.number().min(0, "Amount must be at least 0"),
  refundable: z.boolean(),
  status: z.enum(["active", "inactive"]).optional(),
});

// Partial schema for PUT updates
export const UpdateDeliveryChargeSchema = DeliveryChargeSchema.partial();

export type DeliveryChargeInput = z.infer<typeof DeliveryChargeSchema>;
export type UpdateDeliveryChargeInput = z.infer<
  typeof UpdateDeliveryChargeSchema
>;
