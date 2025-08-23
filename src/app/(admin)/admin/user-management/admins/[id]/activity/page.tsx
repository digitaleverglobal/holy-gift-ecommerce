import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EmployeesActivityPage from "@/features/admin/employees/components/EmployeeActivityPage";
import { getSingleAdmin } from "@/features/admin/employees/lib/getEmployee";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id: adminId } = await params;
  const adminDetails = await getSingleAdmin(adminId);

  const breadcrumbsItems = [
    { label: "Dasboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    { label: "Activity", href: "" },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <EmployeesActivityPage adminDetails={adminDetails.data} />;
    </>
  );
};

export default page;
