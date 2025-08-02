import CategoriesPage from "@/features/admin/categories/components/CategoriesPage";
import { getCategories } from "@/features/admin/categories/server/data/getCategories";
import { ICategory } from "@/features/admin/categories/types/categoryType";
import React from "react";

const page = async () => {
  const res = await getCategories();
  const categories = res.status ? res.data : ([] as ICategory[]);
  return (
    <div>
      <CategoriesPage initialCategories={categories} />
    </div>
  );
};

export default page;
