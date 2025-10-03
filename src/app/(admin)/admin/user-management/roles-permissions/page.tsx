import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import RolesListPageSkeleton from "@/features/admin/role/components/RoleListPageSkeleton";
import RolesListPage from "@/features/admin/role/components/RolesListPage";
import getRoles from "@/features/admin/role/lib/getRoles";
import { getServerAuthSession } from "@/lib/authOptions";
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  console.log(roles);
  return (
    <>
      <AccessWrapperNew
        permissionCode={PERMISSIONS.ROLE_PERMISSION.VIEW}
        loader={<RolesListPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <RolesListPage
          roles={roles.data.roles}
          // pagination={roles.data.pagination}
        />
      </AccessWrapperNew>
    </>
  );
};

export default page;
