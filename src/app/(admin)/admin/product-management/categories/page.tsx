import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CategoriesPage from "@/features/admin/categories/components/CategoriesPage";
import getCategories from "@/features/admin/categories/lib/getCategories";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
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
    <StrictUserPermissionsWrapper permission={PERMISSIONS.CATEGORY.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <CategoriesPage
        categoriesPromise={categoriesPromise}
        user={session?.user}
      />
    </StrictUserPermissionsWrapper>
  );
};

export default page;
