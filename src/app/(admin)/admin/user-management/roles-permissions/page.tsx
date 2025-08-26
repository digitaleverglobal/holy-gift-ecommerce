import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import RolesListPage from "@/features/admin/role/components/RolesListPage";
import getRoles from "@/features/admin/role/lib/getRoles";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
  ];

  const roles = await getRoles();
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <RolesListPage
        roles={roles.data.roles}
        // pagination={roles.data.pagination}
      />
    </>
  );
};

export default page;
