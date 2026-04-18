import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CreateEmployeePage from "@/features/admin/employees/components/CreateEmployeePage";
import getRoles from "@/features/admin/employees/lib/getRoles";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { IRole } from "@/features/admin/role/types/role.types";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    {
      label: "Create Admin",
      href: "/admin/user-management/admins/create-admin",
    },
  ];
  const adminRolesRes = await getRoles();
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.ADMIN.MANAGE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateEmployeePage adminRoles={adminRolesRes.data.roles as IRole[]} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
