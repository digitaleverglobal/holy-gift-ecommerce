"use server";
import dbConnect from "@/database/db";
import { ZodError } from "zod";
import {
  CategoryInput,
  categoryValidationSchema,
} from "../../validation/categoryValidation";
import CategoryModel from "../../schema/categorySchema";

export const createCategory = async (data: unknown) => {
  try {
    // Connect to DB
    await dbConnect();

    // Validate with Zod
    const validatedData: CategoryInput = categoryValidationSchema.parse(data);

    // Create category
    const category = await CategoryModel.create(validatedData);

    return {
      status: true,
      data: category,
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
