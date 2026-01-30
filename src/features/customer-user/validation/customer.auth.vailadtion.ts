import { thanasByCity } from "@/features/client/product/lib/bangladesh-locations";
import { validatePhoneNumber } from "@/features/client/product/util";
import z from "zod";

export const registrationSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters long")
      .max(100, "Name cannot exceed 100 characters"),
    phone: z
      .string()
      .min(1, "Phone is required")
      .refine(
        (val) => {
          const validation = validatePhoneNumber(val);
          return validation.isValid;
        },
        {
          message:
            "Please enter a valid Bangladesh phone number (e.g., 01712345678)",
        }
      ),
    email: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => {
          if (!val || val === "") return true;
          return z.string().email().safeParse(val).success;
        },
        {
          message: "Please enter a valid email address",
        }
      ),
    password: z
      .string()
      .min(1, "Password is required")
      .min(8, "Password must be at least 8 characters long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    agreeTerms: z
      .boolean()
      .refine(
        (val) => val === true,
        "You must agree to the terms and conditions"
      ),
    address: z
      .string()
      .min(1, "Address is required")
      .min(5, "Address must be at least 5 characters long")
      .max(500, "Address cannot exceed 500 characters"),
    district: z.string().min(1, "District is required"),
    thana: z.string().min(1, "Thana is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      if (!data.district) return false;
      const availableThanas = thanasByCity[data.district] || [];
      return availableThanas.includes(data.thana);
    },
    {
      message: "Please select a valid thana for the selected district",
      path: ["thana"],
    }
  );

//login
export const loginSchema = z.object({
  phoneOrEmail: z.string().min(1, "Phone or email is required"),
  password: z.string().min(1, "Password is required"),
});
