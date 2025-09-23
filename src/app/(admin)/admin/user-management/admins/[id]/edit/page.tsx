import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateEmployeePageSkeleton from "@/features/admin/employees/components/CreateEmployeeSkeleton";
import EditEmployeePage from "@/features/admin/employees/components/EditEmployeePage";
import { getSingleAdmin } from "@/features/admin/employees/lib/getEmployee";
import getRoles from "@/features/admin/employees/lib/getRoles";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id: adminId } = await params;
  const adminDetails = await getSingleAdmin(adminId);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    { label: "Activity", href: "" },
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
        <EditEmployeePage
          adminData={adminDetails.data}
          adminRoles={adminRolesRes.data.roles}
        />
      </AccessWrapperNew>
    </>
  );
};

export default page;
