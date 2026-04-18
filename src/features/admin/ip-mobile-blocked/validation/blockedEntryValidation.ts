import { z } from "zod";

// IP address validation regex
const ipRegex =
  /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

// Mobile number validation regex (Bangladesh format)
const mobileRegex = /^(?:\+880|880|0)?1[3-9]\d{8}$/;

// Base schema for blocked entries
export const BlockedEntrySchema = z.object({
  type: z.enum(["ip", "mobile"]),
  value: z.string().min(1, "Value is required").trim(),
  note: z.string().max(500, "Note cannot exceed 500 characters").optional(),
});

// Create schema with conditional validation
export const CreateBlockedEntrySchema = BlockedEntrySchema.refine(
  (data) => {
    if (data.type === "ip") {
      return ipRegex.test(data.value);
    }
    if (data.type === "mobile") {
      return mobileRegex.test(data.value);
    }
    return false;
  },
  {
    message: "Invalid format for the selected type",
    path: ["value"],
  }
);

// Update schema (all fields optional except id)
export const UpdateBlockedEntrySchema = z.object({
  type: z.enum(["ip", "mobile"]).optional(),
  value: z.string().min(1).trim().optional(),
  note: z.string().max(500).optional(),
});

// Query schema for search and filtering
export const BlockedEntryQuerySchema = z.object({
  page: z.string().optional().default("1").transform(Number),
  limit: z.string().optional().default("10").transform(Number),
  search: z.string().optional(),
  type: z.enum(["ip", "mobile"]).optional(),
  sortBy: z
    .enum(["createdAt", "type", "value"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// Types
export type CreateBlockedEntryInput = z.infer<typeof CreateBlockedEntrySchema>;
export type UpdateBlockedEntryInput = z.infer<typeof UpdateBlockedEntrySchema>;
export type BlockedEntryQuery = z.infer<typeof BlockedEntryQuerySchema>;
