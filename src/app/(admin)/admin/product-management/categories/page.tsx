import CategoriesPage from "@/features/admin/categories/components/CategoriesPage";
import getCategories from "@/features/admin/categories/lib/getCategories";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const categoriesPromise = getCategories();
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <div>
      <CategoriesPage
        categoriesPromise={categoriesPromise}
        user={session?.user}
      />
    </div>
  );
};

export default page;
