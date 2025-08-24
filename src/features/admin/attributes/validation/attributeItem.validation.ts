import mongoose from "mongoose";
import { z } from "zod";

const createAttributeItemSchema = z.object({
  item_name: z.string().min(1, "Attribute name is required"),
  attribute_id: z.string(),
});
const updateAttributeItemSchema = z.object({
  item_name: z.string().min(1, "Attribute name is required").optional(),
  attribute_id: z.string().optional(),
});

export const AttributeItemValidation = {
  createAttributeItemSchema,
  updateAttributeItemSchema,
};

// Validation schema for attribute items
export const attributeItemValidationSchema = z.object({
  attribute_id: z.string().min(1, "Please select an attribute"),
  items_input: z.string().min(1, "At least one item is required"),
});
