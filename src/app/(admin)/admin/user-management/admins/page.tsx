import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import EmployeesListPageSkeleton from "@/features/admin/employees/components/EmployeeListPageSkeleton";
import EmployesslistPage from "@/features/admin/employees/components/EmployeesListPage";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
  ];
  const admins = await getAdmins();
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.ADMIN.MANAGE}
        loader={<EmployeesListPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <EmployesslistPage admins={admins.data.users as IAdmin[]} />
      </AccessWrapper>
    </>
  );
};

export default page;
