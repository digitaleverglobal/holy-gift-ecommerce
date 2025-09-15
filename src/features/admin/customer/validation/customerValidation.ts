import { z } from "zod";

export const CustomerSchema = z.object({
  name: z.string().min(1, "Name is required").max(150),
  phone: z.string().min(6, "Invalid phone").max(20),
  alternative_phone: z.string().min(6).max(20).optional(),
  email: z.string().email("Invalid email").optional(),
  address: z.string().min(5, "Address too short"),
  district: z.string().min(2, "District required"),
  joined: z.date().optional(),
  status: z
    .enum(["active", "inactive", "blocked", "blacklisted"])
    .default("active"),
  total_order: z.number().min(0).default(0),
  total_completed_order: z.number().min(0).default(0),
});

export type CustomerInput = z.infer<typeof CustomerSchema>;
