import z from "zod";

export const supportTicketValidationSchema = z.object({
  support_category: z.string().min(1, "Please select a category"),
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be less than 200 characters"),
  customer_name: z.string().min(1, "Customer name is required"),
  customer_number: z.string().min(1, "Customer number is required"),
  customer_email: z
    .string()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  description: z.string().min(1, "Description is required"),
  status: z.enum(["pending", "inprogress", "resolved", "closed"]),
  priority: z.enum(["low", "medium", "high"]),
});

export const updateTicketValidationSchema = z.object({
  support_category: z.string().min(1, "Please select a category"),
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be less than 200 characters"),
  customer_name: z.string().min(1, "Customer name is required"),
  customer_number: z.string().min(1, "Customer number is required"),
  customer_email: z
    .string()
    .email("Invalid email address")
    .optional()
    .or(z.literal("")),
  attachments: z.array(z.string()).optional(),
  description: z.string().min(1, "Description is required"),
  status: z.enum(["pending", "inprogress", "resolved", "closed"]),
  priority: z.enum(["low", "medium", "high"]),
});
