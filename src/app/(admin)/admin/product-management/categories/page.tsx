import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "Categories", href: "/admin/product-management/categories" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <CategoriesPage
        categoriesPromise={categoriesPromise}
        user={session?.user}
      />
    </div>
  );
};

export default page;
