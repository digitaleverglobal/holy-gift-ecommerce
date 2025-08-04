"use server";
import { CategoryValidation } from "./../../validation/categoryValidation";
import { ZodError } from "zod";
import CategoryModel from "../../schema/categorySchema";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/database/db";

export const updateCategoryById = async (id: string, data: unknown) => {
  try {
    await connectToDatabase();

    const validatedData = CategoryValidation.categoryValidationSchema
      .partial()
      .parse(data); // allow partial updates

    const updatedCategory = await CategoryModel.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    );

    if (!updatedCategory) {
      return {
        status: false,
        message: "Category not found.",
      };
    }
    // Revalidate the path to update the cache
    revalidatePath("/admin/product-management/categories");

    return {
      status: true,
      data: JSON.parse(JSON.stringify(updatedCategory)),
    };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        status: false,
        errorType: "validation",
        errors: error.flatten().fieldErrors,
      };
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as any).code === 11000
    ) {
      return {
        status: false,
        errorType: "duplicate",
        message: "Category with this slug already exists.",
      };
    }

    console.error("❌ Error in updateCategory:", error);
    return {
      status: false,
      errorType: "server",
      message: "Failed to update category.",
    };
  }
};
