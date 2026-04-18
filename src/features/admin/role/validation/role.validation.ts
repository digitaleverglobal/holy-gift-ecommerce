import { z } from "zod";

export const createRoleSchema = z.object({
  role_name: z.string().min(1, "Role name is required").trim(),
  permissions: z
    .array(z.string().min(1, "Permission ID is required"))
    .optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const updateRoleSchema = z.object({
  role_name: z.string().min(1, "Role name is required").trim().optional(),
  permissions: z
    .array(z.string().min(1, "Permission ID is required"))
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const roleIdSchema = z.object({
  id: z.string().min(1, "Role ID is required"),
});

// Role status validation
export const roleStatusSchema = z.object({
  status: z.enum(["active", "inactive"], {
    message: "Status must be either 'active' or 'inactive'",
  }),
});

// Bulk operations validation
export const bulkRoleUpdateSchema = z.object({
  role_ids: z
    .array(z.string().min(1, "Role ID is required"))
    .min(1, "At least one role ID is required"),
  status: z.enum(["active", "inactive"]).optional(),
});

// Role assignment validation
export const roleAssignmentSchema = z.object({
  user_id: z.string().min(1, "User ID is required"),
  role_id: z.string().min(1, "Role ID is required"),
});
