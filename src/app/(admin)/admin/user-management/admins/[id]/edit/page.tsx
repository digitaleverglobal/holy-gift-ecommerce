import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import EditEmployeePage from "@/features/admin/employees/components/EditEmployeePage";
import { getSingleAdmin } from "@/features/admin/employees/lib/getEmployee";
import getRoles from "@/features/admin/employees/lib/getRoles";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id: adminId } = await params;
  const adminDetails = await getSingleAdmin(adminId);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    { label: "Edit", href: "" },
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
        <EditEmployeePage
          adminData={adminDetails.data}
          adminRoles={adminRolesRes.data.roles}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
