import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import ViewRolePage from "@/features/admin/role/components/ViewRolePage";
import { getRoleById } from "@/features/admin/role/lib/getRoles";
import { getServerAuthSession } from "@/lib/authOptions";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const roleDetails = await getRoleById(id);

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Roles & Permissions",
      href: "/admin/user-management/roles-permissions",
    },
    {
      label: "View Role",
      href: "/admin/user-management/roles-permissions/view-role",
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
        <ViewRolePage roleDetails={roleDetails.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
