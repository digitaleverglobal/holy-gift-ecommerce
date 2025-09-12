import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditEmployeePage from "@/features/admin/employees/components/EditEmployeePage";
import getRoles from "@/features/admin/employees/lib/getRoles";
import EditRolePage from "@/features/admin/role/components/EditRolePage";
import { getRoleById } from "@/features/admin/role/lib/getRoles";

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
  console.log(roleDetails);
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditRolePage roleDetails={roleDetails.data} />
    </>
  );
};

export default page;
