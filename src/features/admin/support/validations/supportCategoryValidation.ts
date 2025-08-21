import z from "zod";

// Validation schema
export const supportCategoryValidationSchema = z.object({
  category_name: z
    .string()
    .min(1, "Category name is required")
    .max(100, "Category name must be less than 100 characters"),
  status: z.enum(["active", "inactive"], {
    error: "Please select a status",
  }),
});
