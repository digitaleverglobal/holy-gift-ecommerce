import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EmployeesActivityPage from "@/features/admin/employees/components/EmployeeActivityPage";
import EmployeesListPageSkeleton from "@/features/admin/employees/components/EmployeeListPageSkeleton";
import { getSingleAdmin } from "@/features/admin/employees/lib/getEmployee";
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
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <StrictUserPermissionsWrapper
        permissionCode={PERMISSIONS.ADMIN.ANALYTICS}
        loader={<EmployeesListPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <EmployeesActivityPage adminDetails={adminDetails.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
