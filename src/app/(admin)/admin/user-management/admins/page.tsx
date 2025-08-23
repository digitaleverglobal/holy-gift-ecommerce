import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import EmployesslistPage from "@/features/admin/employees/components/EmployeesListPage";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
  ];
  const admins = await getAdmins();

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <EmployesslistPage admins={admins.data.users as IAdmin[]} />
      Employes
    </>
  );
};

export default page;
