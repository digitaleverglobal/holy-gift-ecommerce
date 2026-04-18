import z from "zod";

export const supplierValidationSchema = z.object({
  name: z
    .string()
    .min(1, "Supplier name is required")
    .max(100, "Name must be less than 100 characters"),
  email: z
    .string()
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "Invalid email address",
    })
    .optional(),
  address: z
    .string()
    .min(1, "Address is required")
    .max(200, "Address must be less than 200 characters"),
  phone: z
    .string()
    .min(11, "Phone number must be exactly 11 digits")
    .max(11, "Phone number must be exactly 11 digits")
    .regex(
      /^0\d{10}$/,
      "Phone must be 11 digits starting with 0 (e.g., 01701741656)"
    ),
  previous_due: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format")
    .refine(
      (val) => Number.parseFloat(val) >= 0,
      "Previous due cannot be negative"
    ),
});
