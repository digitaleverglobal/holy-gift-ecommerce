import z from "zod";

export const customerValidationSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(20, "Phone number must be less than 20 digits")
    .regex(/^[0-9+\-\s()]+$/, "Invalid phone number format"),
  alternative_phone: z
    .string()
    .max(20, "Alternative phone must be less than 20 digits")
    .regex(/^[0-9+\-\s()]*$/, "Invalid phone number format")
    .optional()
    .or(z.literal("")),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  address: z
    .string()
    .min(1, "Address is required")
    .max(500, "Address must be less than 500 characters"),
  district: z
    .string()
    .min(1, "District is required")
    .max(100, "District must be less than 100 characters"),
  customer_tag: z.string().optional(),
  notes: z
    .string()
    .max(1000, "Notes must be less than 1000 characters")
    .optional()
    .or(z.literal("")),
  status: z.enum(["active", "inactive", "blocked", "blacklisted"]).optional(),
});
