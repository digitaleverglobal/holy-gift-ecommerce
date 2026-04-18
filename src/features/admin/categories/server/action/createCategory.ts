"use server";
import { ZodError } from "zod";
import CategoryModel from "../../schema/categorySchema";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/database/db";
import { CategoryValidation } from "../../validation/categoryValidation";

export const createCategory = async (data: unknown) => {
  try {
    // Connect to DB
    await connectToDatabase();

    // Validate with Zod
    const validatedData =
      CategoryValidation.categoryValidationSchema.parse(data);

    // Create category
    const category = await CategoryModel.create(validatedData);

    revalidatePath("/admin/product-management/categories");
    return {
      status: true,
      data: JSON.parse(JSON.stringify(category)),
    };
  } catch (error) {
    if (error instanceof ZodError) {
      // Zod validation error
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
      // MongoDB duplicate key error
      return {
        status: false,
        errorType: "duplicate",
        message: "Category with this slug already exists.",
      };
    }

    // Other/unexpected errors
    console.error("❌ Error in createCategory:", error);
    return {
      status: false,
      errorType: "server",
      message: "Something went wrong while creating the category.",
    };
  }
};
