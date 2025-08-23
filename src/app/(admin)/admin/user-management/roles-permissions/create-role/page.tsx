import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateRolePage from "@/features/admin/role/components/CreateRolePermissionPage";
import getPermissions from "@/features/admin/role/lib/getPermissions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    // { label: "User Management", href: "/admin/user-management" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
    {
      label: "Create Role",
      href: "/admin/user-management/roles-permissions/create-role",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateRolePage />
    </>
  );
};

export default page;
