"use server";
import dbConnect from "@/database/db";
import CategoryModel from "../../schema/categorySchema";
import { revalidatePath } from "next/cache";

export const deleteCategoryById = async (id: string) => {
  try {
    await dbConnect();

    const deletedCategory = await CategoryModel.findByIdAndDelete(id);

    if (!deletedCategory) {
      return {
        status: false,
        message: "Category not found.",
      };
    }

    revalidatePath("/admin/product-management/categories");

    return {
      status: true,
      message: "Category deleted successfully.",
    };
  } catch (error) {
    console.error("❌ Error in deleteCategory:", error);
    return {
      status: false,
      message: "Failed to delete category.",
    };
  }
};
