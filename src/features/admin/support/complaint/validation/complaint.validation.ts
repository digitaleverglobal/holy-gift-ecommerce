import { z } from "zod";

// ═══════════════════════════════════════════════════════════════
// 🆕 COMPLAINT SYSTEM VALIDATION SCHEMAS
// ═══════════════════════════════════════════════════════════════

/**
 * Validation schema for creating a new complaint
 * This extends the support ticket with complaint-specific fields
 */
export const createComplaintSchema = z.object({
  // Customer Information
  customer_name: z
    .string()
    .min(1, "Customer name is required")
    .max(100, "Customer name cannot exceed 100 characters"),
  customer_number: z
    .string()
    .min(1, "Customer number is required")
    .max(20, "Customer number cannot exceed 20 characters"),
  customer_email: z
    .string()
    .email("Invalid email format")
    .optional()
    .or(z.literal("")),
  order_invoice_id: z
    .string()
    .trim()
    .max(64, "Invoice ID cannot exceed 64 characters")
    .optional()
    .or(z.literal("")),

  // Complaint Details
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters"),
  description: z
    .string()
    .min(1, "Description is required")
    .max(5000, "Description cannot exceed 5000 characters"),

  // Category & Priority
  // Accept either MongoDB ObjectId or category name (will be resolved to ID in API)
  support_category: z.string().min(1, "Support category is required"),

  // Complaint-Specific Fields
  complaint_team: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID format")
    .optional()
    .or(z.literal("")), // Optional for auto-assignment
  sla_priority: z.enum(["critical", "urgent", "normal"], {
    message: "SLA priority must be critical, urgent, or normal",
  }),

  // Optional initial assignment
  assign_to: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid agent ID format")
    .optional()
    .or(z.literal("")),

  // Priority for general support ticket
  priority: z
    .enum(["low", "medium", "high"], {
      message: "Priority must be low, medium, or high",
    })
    .optional(),

  // Customer satisfaction tracking (optional)
  customer_satisfied: z.boolean().optional(),

  // Additional notes
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional(),
});

/**
 * Validation schema for updating a complaint. Every field is optional; send
 * only what changed. Resolve/close/escalate have their own actions, so status
 * here is limited to the open statuses and escalation_level is not accepted.
 */
export const updateComplaintSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(1, "Customer name is required")
    .max(100, "Customer name cannot exceed 100 characters")
    .optional(),
  customer_number: z
    .string()
    .trim()
    .min(1, "Customer number is required")
    .max(20, "Customer number cannot exceed 20 characters")
    .optional(),
  customer_email: z
    .string()
    .trim()
    .email("Invalid email format")
    .optional()
    .or(z.literal("")),
  // "" unlinks the order
  order_invoice_id: z
    .string()
    .trim()
    .max(64, "Invoice ID cannot exceed 64 characters")
    .optional(),
  support_category: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format")
    .optional(),
  status: z
    .enum(["pending", "inprogress"], {
      message: "Use the resolve or close action to complete a complaint",
    })
    .optional(),
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(5000, "Description cannot exceed 5000 characters")
    .optional(),
  priority: z
    .enum(["low", "medium", "high"], {
      message: "Priority must be low, medium, or high",
    })
    .optional(),
  sla_priority: z
    .enum(["critical", "urgent", "normal"], {
      message: "SLA priority must be critical, urgent, or normal",
    })
    .optional(),
  complaint_team: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID format")
    .optional(),
  customer_satisfied: z.boolean().optional(),
  customer_feedback: z
    .string()
    .max(500, "Feedback cannot exceed 500 characters")
    .optional(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional(),
});

/**
 * Validation schema for resolving a complaint
 */
export const resolveComplaintSchema = z.object({
  resolution_notes: z
    .string()
    .min(1, "Resolution notes are required")
    .max(1000, "Resolution notes cannot exceed 1000 characters"),
  customer_satisfied: z.boolean().optional(),
  customer_feedback: z
    .string()
    .max(500, "Feedback cannot exceed 500 characters")
    .optional(),
});

/**
 * Validation schema for assigning/reassigning a complaint
 */
export const assignComplaintSchema = z
  .object({
    assign_to_agent: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid agent ID format")
      .optional(),
    assign_to_team: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID format")
      .optional(),
    reassignment_reason: z
      .string()
      .max(500, "Reassignment reason cannot exceed 500 characters")
      .optional(),
  })
  .refine((data) => data.assign_to_agent || data.assign_to_team, {
    message: "Either assign_to_agent or assign_to_team must be provided",
  });

/**
 * Validation schema for adding communication to a complaint
 */
export const addCommunicationSchema = z.object({
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message cannot exceed 2000 characters"),
  is_internal: z.boolean().default(false),
  attachments: z.array(z.string()).optional(),
});

/**
 * Validation schema for escalating a complaint
 */
export const escalateComplaintSchema = z.object({
  escalation_level: z.number().min(1).max(3),
  escalation_reason: z
    .string()
    .min(1, "Escalation reason is required")
    .max(500, "Escalation reason cannot exceed 500 characters"),
});

/**
 * Validation schema for filtering complaints in list view
 */
export const complaintFilterSchema = z.object({
  status: z.enum(["pending", "inprogress", "resolved", "closed"]).optional(),
  ticket_type: z.enum(["fcr", "complaint"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  sla_priority: z.enum(["critical", "urgent", "normal"]).optional(),
  complaint_team: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID format")
    .optional(),
  escalation_level: z.number().min(0).max(3).optional(),
  sla_breached: z.boolean().optional(),
  search: z.string().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

// Export TypeScript types from schemas
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintInput = z.infer<typeof updateComplaintSchema>;
export type ResolveComplaintInput = z.infer<typeof resolveComplaintSchema>;
export type AssignComplaintInput = z.infer<typeof assignComplaintSchema>;
export type AddCommunicationInput = z.infer<typeof addCommunicationSchema>;
export type EscalateComplaintInput = z.infer<typeof escalateComplaintSchema>;
export type ComplaintFilterInput = z.infer<typeof complaintFilterSchema>;
