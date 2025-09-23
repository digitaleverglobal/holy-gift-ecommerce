import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateEmployeePage from "@/features/admin/employees/components/CreateEmployeePage";
import CreateEmployeePageSkeleton from "@/features/admin/employees/components/CreateEmployeeSkeleton";
import getRoles from "@/features/admin/employees/lib/getRoles";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { IRole } from "@/features/admin/role/types/role.types";
import { getServerAuthSession } from "@/lib/authOptions";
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapperNew
        permissionCode={PERMISSIONS.ADMIN.MANAGE}
        loader={<CreateEmployeePageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateEmployeePage adminRoles={adminRolesRes.data.roles as IRole[]} />
      </AccessWrapperNew>
    </>
  );
};

export default page;
