import { z } from "zod";

const createAdminSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  email: z.email("Invalid email format"),
  phone: z.string().min(11, "Phone number is too short").optional(),
  address: z.string().optional(),
  image: z.string().url("Image must be a valid URL").optional(),
  role: z.string().min(1, "Role is required").optional(), // Foreign key to roles._id
  admin_role: z.string().optional(), // Foreign key to admin_roles._id
  basic_salary: z.number().min(0, "Salary must be 0 or greater").optional(),
  employee_id: z
    .string()
    .trim()
    .min(1, "Employee ID cannot be empty")
    .optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  isActive: z.boolean().optional(),
});

const updateAdminSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  email: z.email("Invalid email format").optional(),
  phone: z.string().min(11, "Phone number is too short").optional(),
  address: z.string().optional(),
  image: z.string().url("Image must be a valid URL").optional(),
  role: z.string().min(1, "Role is required").optional(),
  admin_role: z.string().optional(),
  basic_salary: z.number().min(0, "Salary must be 0 or greater").optional(),
  employee_id: z
    .string()
    .trim()
    .min(1, "Employee ID cannot be empty")
    .optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional(),
  isActive: z.boolean().optional(),
});

export const AdminValidation = {
  createAdminSchema,
  updateAdminSchema,
};
