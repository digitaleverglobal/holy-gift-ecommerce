import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CreateRolePage from "@/features/admin/role/components/CreateRolePermissionPage";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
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
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.ROLE_PERMISSION.VIEW}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <CreateRolePage />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
