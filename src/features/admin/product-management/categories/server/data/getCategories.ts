"use server";
import dbConnect from "@/database/db";
import CategoryModel from "../../schema/categorySchema";

export const getCategories = async () => {
  try {
    await dbConnect();
    const categories = await CategoryModel.find().sort({ createdAt: -1 });
    return {
      status: true,
      data: JSON.parse(JSON.stringify(categories)),
    };
  } catch (error) {
    console.error("❌ Error in getAllCategories:", error);
    return {
      status: false,
      message: "Failed to fetch categories.",
    };
  }
};

export const getCategory = async (identifier: string) => {
  try {
    await dbConnect();
    const category = await CategoryModel.findOne({
      $or: [{ slug: identifier }, { _id: identifier }],
    });

    if (!category) {
      return {
        status: false,
        message: "Category not found.",
      };
    }

    return {
      status: true,
      data: JSON.parse(JSON.stringify(category)),
    };
  } catch (error) {
    console.error("❌ Error in getCategory:", error);
    return {
      status: false,
      message: "Failed to fetch the category.",
    };
  }
};
