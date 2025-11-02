import { z } from "zod";

// IPv4 validation regex
const ipv4Regex =
  /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

export const CreateOfficeIpSchema = z.object({
  ip_address: z
    .string()
    .min(1, "IP address is required")
    .regex(ipv4Regex, "Please enter a valid IPv4 address")
    .trim(),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .trim()
    .optional(),
  is_active: z.boolean().default(true),
});

export const UpdateOfficeIpSchema = z.object({
  ip_address: z
    .string()
    .min(1, "IP address is required")
    .regex(ipv4Regex, "Please enter a valid IPv4 address")
    .trim()
    .optional(),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .trim()
    .optional(),
  is_active: z.boolean().optional(),
});

export const OfficeIpQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  is_active: z
    .string()
    .transform((val) => {
      if (val === "true") return true;
      if (val === "false") return false;
      return undefined;
    })
    .optional(),
  sortBy: z.enum(["createdAt", "ip_address", "is_active"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateOfficeIpInput = z.infer<typeof CreateOfficeIpSchema>;
export type UpdateOfficeIpInput = z.infer<typeof UpdateOfficeIpSchema>;
export type OfficeIpQueryInput = z.infer<typeof OfficeIpQuerySchema>;
