import { z } from "zod";

export const createPermissionSchema = z.object({
  feature_name: z
    .string()
    .min(2, "Feature name must be at least 2 characters")
    .max(50, "Feature name cannot exceed 50 characters")
    .trim(),
  permission_code: z
    .string()
    .min(1, "Permission code is required")
    // .regex(
    //   /^[A-Z_]+$/,
    //   "Permission code must contain only uppercase letters and underscores"
    // )
    .trim(),
  permission: z
    .string()
    .min(2, "Permission must be at least 2 characters")
    .max(100, "Permission cannot exceed 100 characters")
    .trim(),
});

export const updatePermissionSchema = z.object({
  feature_name: z
    .string()
    .min(2, "Feature name must be at least 2 characters")
    .max(50, "Feature name cannot exceed 50 characters")
    .trim()
    .optional(),
  permission_code: z
    .string()
    .min(1, "Permission code is required")
    .regex(
      /^[A-Z_]+$/,
      "Permission code must contain only uppercase letters and underscores"
    )
    .trim()
    .optional(),
  permission: z
    .string()
    .min(2, "Permission must be at least 2 characters")
    .max(100, "Permission cannot exceed 100 characters")
    .trim()
    .optional(),
});

export const permissionIdSchema = z.object({
  id: z.string().min(1, "Permission ID is required"),
});

// Permission feature validation
export const permissionFeatureSchema = z.object({
  feature_name: z.enum(
    ["Product", "Category", "Order", "User", "Role", "Dashboard", "Settings"],
    {
      message: "Invalid feature name",
    }
  ),
});

// Common pagination schema for permissions
export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});
