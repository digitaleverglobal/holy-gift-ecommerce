import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import EditEmployeePage from "@/features/admin/employees/components/EditEmployeePage";
import getRoles from "@/features/admin/employees/lib/getRoles";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CreateRolePageSkeleton from "@/features/admin/role/components/CreateRolePageSkeleton";
import EditRolePage from "@/features/admin/role/components/EditRolePage";
import { getRoleById } from "@/features/admin/role/lib/getRoles";
import { getServerAuthSession } from "@/lib/authOptions";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const roleDetails = await getRoleById(id);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
    {
      label: "Edit Role",
      href: "/admin/user-management/roles-permissions/edit-role",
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
        <EditRolePage roleDetails={roleDetails.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
