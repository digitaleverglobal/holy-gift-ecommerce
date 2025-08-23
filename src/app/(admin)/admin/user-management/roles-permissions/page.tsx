import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import RolesListPage from "@/features/admin/role/components/RolesListPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <RolesListPage />
    </>
  );
};

export default page;
