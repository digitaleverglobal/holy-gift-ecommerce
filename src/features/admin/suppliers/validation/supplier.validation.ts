import z from "zod";

export const supplierValidationSchema = z.object({
  name: z
    .string()
    .min(1, "Supplier name is required")
    .max(100, "Name must be less than 100 characters"),
  email: z.string().email("Invalid email address"),
  address: z
    .string()
    .min(1, "Address is required")
    .max(200, "Address must be less than 200 characters"),
  phone: z.string().regex(/^\d{11}$/, "Phone number must be exactly 11 digits"),
  previous_due: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format")
    .refine(
      (val) => Number.parseFloat(val) >= 0,
      "Previous due cannot be negative"
    ),
});
