import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import CreateRolePageSkeleton from "@/features/admin/role/components/CreateRolePageSkeleton";
import ViewRolePage from "@/features/admin/role/components/ViewRolePage";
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
      <AccessWrapperNew
        permissionCode={PERMISSIONS.ROLE_PERMISSION.VIEW}
        loader={<CreateRolePageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ViewRolePage roleDetails={roleDetails.data} />
      </AccessWrapperNew>
    </>
  );
};

export default page;
