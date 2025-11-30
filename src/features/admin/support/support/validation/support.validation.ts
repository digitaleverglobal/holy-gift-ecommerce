import { z } from "zod";

export const SupportStatus = z.enum(
  ["pending", "inprogress", "resolved", "closed"],
  {
    message: "Status must be pending, inprogress, resolved, or closed",
  }
);

export const SupportPriority = z.enum(["low", "medium", "high"], {
  message: "Priority must be low, medium, or high",
});

export const createSupportSchema = z.object({
  support_category: z.string().min(1, "Support category is required"),
  title: z
    .string()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  customer_name: z
    .string()
    .min(2, "Customer name must be at least 2 characters")
    .max(100, "Customer name cannot exceed 100 characters")
    .trim(),
  customer_number: z
    .string()
    .min(10, "Customer number must be at least 10 characters")
    .max(20, "Customer number cannot exceed 20 characters")
    .trim(),
  customer_email: z.string().email("Invalid email format").trim(),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .trim(),
  // Changed: attachments now store relative paths instead of full URLs
  attachments: z
    .array(z.string().min(1, "Attachment path cannot be empty"))
    .optional()
    .default([]),
  status: SupportStatus.default("pending"),
  priority: SupportPriority.default("medium"),
  assign_by: z.string().optional(),
  assign_to: z.string().optional(),
});

export const updateSupportSchema = z.object({
  support_category: z
    .string()
    .min(1, "Support category is required")
    .optional(),
  title: z
    .string()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title cannot exceed 200 characters")
    .trim()
    .optional(),
  customer_name: z
    .string()
    .min(2, "Customer name must be at least 2 characters")
    .max(100, "Customer name cannot exceed 100 characters")
    .trim()
    .optional(),
  customer_number: z
    .string()
    .min(10, "Customer number must be at least 10 characters")
    .max(20, "Customer number cannot exceed 20 characters")
    .trim()
    .optional(),
  customer_email: z.string().email("Invalid email format").trim().optional(),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .trim()
    .optional(),
  // Changed: attachments now store relative paths
  attachments: z
    .array(z.string().min(1, "Attachment path cannot be empty"))
    .optional(),
  status: SupportStatus.optional(),
  priority: SupportPriority.optional(),
  assign_by: z.string().optional(),
  assign_to: z.string().optional(),
  completed_by: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const supportIdSchema = z.object({
  id: z.string().min(1, "Support ID is required"),
});

export const assignSupportSchema = z.object({
  assign_to: z.string().min(1, "Assign to user ID is required"),
});

export const completeSupportSchema = z.object({
  status: z.enum(["resolved", "closed"]),
  completed_by: z.string().min(1, "Completed by user ID is required"),
});
