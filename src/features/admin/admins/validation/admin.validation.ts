import { z } from "zod";

const adminSchema = z.object({
  _id: z.string().optional(), // Primary key
  name: z.string().min(1, "Name is required").optional(),
  email: z.email("Invalid email format"),
  phone: z.string().min(11, "Phone number is too short").optional(),
  address: z.string().optional(),
  role: z.string().min(1, "Role is required").optional(), // Foreign key to roles._id
  admin_role: z.string().optional(), // Foreign key to admin_roles._id
  password: z.string().min(6, "Password must be at least 6 characters"),
  updatedAt: z.date().optional(),
  createdAt: z.date().optional(),
});

export const AdminValidation = {
  adminSchema,
};
