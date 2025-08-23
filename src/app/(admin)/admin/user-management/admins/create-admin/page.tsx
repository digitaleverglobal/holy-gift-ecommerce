import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateEmployeePage from "@/features/admin/employees/components/CreateEmployeePage";
import getRoles from "@/features/admin/employees/lib/getRoles";
import { IRole } from "@/features/admin/role/types/role.types";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    {
      label: "Create Admin",
      href: "/admin/user-management/admins/create-admin",
    },
  ];
  const adminRolesRes = await getRoles();
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateEmployeePage adminRoles={adminRolesRes.data.roles as IRole[]} />
    </>
  );
};

export default page;
