import z from "zod";

const createAttributeSchema = z.object({
  name: z.string().min(1, "Attribute name is required"),
});
const updateAttributeSchema = z.object({
  name: z.string().min(1, "Attribute name is required").optional(),
});

export const AttributeValidation = {
  createAttributeSchema,
  updateAttributeSchema,
};
