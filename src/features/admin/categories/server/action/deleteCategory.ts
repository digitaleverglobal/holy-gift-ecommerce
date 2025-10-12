"use server";
import { connectToDatabase } from "@/database/db";
import CategoryModel from "../../schema/categorySchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { revalidatePath } from "next/cache";

export const deleteCategoryById = async (id: string) => {
  try {
    await connectToDatabase();

    // Check if category exists
    const category = await CategoryModel.findById(id);
    if (!category) {
      return {
        status: false,
        message: "Category not found.",
      };
    }

    // Check if category has any products
    const productCount = await ProductModel.countDocuments({
      category_id: id,
    });

    if (productCount > 0) {
      return {
        status: false,
        message: `Cannot delete category. It has ${productCount} product${
          productCount > 1 ? "s" : ""
        } associated with it. Please remove or reassign the products first.`,
      };
    }

    // Delete the category
    await CategoryModel.findByIdAndDelete(id);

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
