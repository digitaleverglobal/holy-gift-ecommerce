import { z } from "zod";

export const createSupplierSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters")
    .trim(),
  email: z.string().email("Invalid email format").trim().toLowerCase(),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address cannot exceed 500 characters")
    .trim(),
  phone: z.coerce
    .number()
    .int("Phone must be a valid number")
    .positive("Phone must be a positive number"),
  previous_due: z.coerce.number().default(0),
});

export const updateSupplierSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters")
    .trim()
    .optional(),
  email: z
    .string()
    .email("Invalid email format")
    .trim()
    .toLowerCase()
    .optional(),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address cannot exceed 500 characters")
    .trim()
    .optional(),
  phone: z.coerce
    .number()
    .int("Phone must be a valid number")
    .positive("Phone must be a positive number")
    .optional(),
  previous_due: z.coerce.number().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const supplierIdSchema = z.object({
  id: z.string().min(1, "Supplier ID is required"),
});

// Supplier search validation
export const supplierSearchSchema = z.object({
  search: z.string().min(1, "Search term is required").trim(),
});

// Bulk operations validation
export const bulkSupplierUpdateSchema = z.object({
  supplier_ids: z
    .array(z.string().min(1, "Supplier ID is required"))
    .min(1, "At least one supplier ID is required"),
  previous_due: z.coerce.number().optional(),
});
