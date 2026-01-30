import { z } from "zod";

// Enum for delivery partner names
export const DeliveryPartnerName = z.enum(
  ["Steadfast Delivery", "Redx", "Pathao"],
  {
    message: "Invalid delivery partner name",
  }
);

// Base schema for common fields
const baseDeliveryPartnerSchema = z.object({
  name: DeliveryPartnerName,
  description: z.string().min(1, "Description is required").trim(),
  icon: z.string().url("Icon must be a valid URL").optional(),
  is_active: z.boolean().default(false),
});

// Conditional schemas based on delivery partner
const steadfastSchema = baseDeliveryPartnerSchema.extend({
  name: z.literal("Steadfast Delivery"),
  api_key: z.string().min(1, "API key is required for Steadfast Delivery"),
  secret_key: z
    .string()
    .min(1, "Secret key is required for Steadfast Delivery"),
});

const redxSchema = baseDeliveryPartnerSchema.extend({
  name: z.literal("Redx"),
  sandbox: z.boolean().default(false),
  access_token: z.string().min(1, "Access token is required for Redx"),
});

const pathaoSchema = baseDeliveryPartnerSchema.extend({
  name: z.literal("Pathao"),
  test_store_id: z.string().optional(),
  store_id: z.string().min(1, "Store ID is required for Pathao"),
  client_id: z.string().min(1, "Client ID is required for Pathao"),
  client_secret: z.string().min(1, "Client secret is required for Pathao"),
  username: z.string().min(1, "Username is required for Pathao"),
  password: z.string().min(1, "Password is required for Pathao"),
});

// Union schema for create/update operations
export const createDeliveryPartnerSchema = z.discriminatedUnion("name", [
  steadfastSchema,
  redxSchema,
  pathaoSchema,
]);

// Update schema - make all fields optional except name
const updateSteadfastSchema = steadfastSchema.partial().extend({
  name: z.literal("Steadfast Delivery"),
});

const updateRedxSchema = redxSchema.partial().extend({
  name: z.literal("Redx"),
});

const updatePathaoSchema = pathaoSchema.partial().extend({
  name: z.literal("Pathao"),
});

export const updateDeliveryPartnerSchema = z.discriminatedUnion("name", [
  updateSteadfastSchema,
  updateRedxSchema,
  updatePathaoSchema,
]);

// Pagination schema
export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().optional().default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

// ID validation
export const deliveryPartnerIdSchema = z.object({
  id: z.string().min(1, "Delivery Partner ID is required"),
});

// Status update schema
export const updateStatusSchema = z.object({
  is_active: z.boolean(),
});

// ============== Account Management Schemas ==============

// Base account schema with common fields
const baseAccountSchema = z.object({
  account_name: z.string().min(1, "Account name is required"),
  account_label: z.string().optional(),
  is_active: z.boolean().default(true),
});

// Steadfast account schema
const steadfastAccountSchema = baseAccountSchema.extend({
  api_key: z.string().min(1, "API key is required for Steadfast"),
  secret_key: z.string().min(1, "Secret key is required for Steadfast"),
});

// Redx account schema
const redxAccountSchema = baseAccountSchema.extend({
  api_key: z.string().optional(),
  secret_key: z.string().optional(),
  sandbox: z.boolean().default(false),
  access_token: z.string().min(1, "Access token is required for Redx"),
});

// Pathao account schema
const pathaoAccountSchema = baseAccountSchema.extend({
  api_key: z.string().optional(),
  secret_key: z.string().optional(),
  sandbox: z.boolean().optional(),
  access_token: z.string().optional(),
  test_store_id: z.string().optional(),
  store_id: z.string().min(1, "Store ID is required for Pathao"),
  client_id: z.string().min(1, "Client ID is required for Pathao"),
  client_secret: z.string().min(1, "Client secret is required for Pathao"),
  username: z.string().min(1, "Username is required for Pathao"),
  password: z.string().min(1, "Password is required for Pathao"),
});

// Create account schemas - all fields are optional except account_name
// The API will validate based on partner type
export const createSteadfastAccountSchema = baseAccountSchema.extend({
  api_key: z.string().min(1, "API key is required for Steadfast"),
  secret_key: z.string().min(1, "Secret key is required for Steadfast"),
});

export const createRedxAccountSchema = baseAccountSchema.extend({
  sandbox: z.boolean().default(false),
  access_token: z.string().min(1, "Access token is required for Redx"),
});

export const createPathaoAccountSchema = baseAccountSchema.extend({
  test_store_id: z.string().optional(),
  store_id: z.string().min(1, "Store ID is required for Pathao"),
  client_id: z.string().min(1, "Client ID is required for Pathao"),
  client_secret: z.string().min(1, "Client secret is required for Pathao"),
  username: z.string().min(1, "Username is required for Pathao"),
  password: z.string().min(1, "Password is required for Pathao"),
});

// Update account schemas - all fields optional
export const updateSteadfastAccountSchema = baseAccountSchema.partial().extend({
  api_key: z.string().optional(),
  secret_key: z.string().optional(),
});

export const updateRedxAccountSchema = baseAccountSchema.partial().extend({
  sandbox: z.boolean().optional(),
  access_token: z.string().optional(),
});

export const updatePathaoAccountSchema = baseAccountSchema.partial().extend({
  test_store_id: z.string().optional(),
  store_id: z.string().optional(),
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
});
