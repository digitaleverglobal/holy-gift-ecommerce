import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CreateRolePageSkeleton from "@/features/admin/role/components/CreateRolePageSkeleton";
import CreateRolePage from "@/features/admin/role/components/CreateRolePermissionPage";
import getPermissions from "@/features/admin/role/lib/getPermissions";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
    {
      label: "Create Role",
      href: "/admin/user-management/roles-permissions/create-role",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.ROLE_PERMISSION.VIEW}
        loader={<CreateRolePageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateRolePage />
      </AccessWrapper>
    </>
  );
};

export default page;
