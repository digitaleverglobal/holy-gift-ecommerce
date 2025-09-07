import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditEmployeePage from "@/features/admin/employees/components/EditEmployeePage";
import { getSingleAdmin } from "@/features/admin/employees/lib/getEmployee";
import getRoles from "@/features/admin/employees/lib/getRoles";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id: adminId } = await params;
  const adminDetails = await getSingleAdmin(adminId);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    { label: "Activity", href: "" },
  ];
  const adminRolesRes = await getRoles();
  console.log(adminDetails.data);
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditEmployeePage
        adminData={adminDetails.data}
        adminRoles={adminRolesRes.data.roles}
      />
    </>
  );
};

export default page;
