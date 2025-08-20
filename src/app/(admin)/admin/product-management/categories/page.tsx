import CategoriesPage from "@/features/admin/categories/components/CategoriesPage";
// import { getCategories } from "@/features/admin/categories/server/data/getCategories";
import getCategories from "@/features/admin/categories/lib/getCategories";
import React from "react";

const page = async () => {
  const categoriesPromise = getCategories();
  // const categories = res.status ? res.data : ([] as ICategory[]);
  return (
    <div>
      <CategoriesPage categoriesPromise={categoriesPromise} />
    </div>
  );
};

export default page;
