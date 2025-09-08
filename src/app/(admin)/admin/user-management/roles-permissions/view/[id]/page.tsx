import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ViewRolePage from "@/features/admin/role/components/ViewRolePage";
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
      label: "View Role",
      href: "/admin/user-management/roles-permissions/view-role",
    },
  ];
  console.log(roleDetails);
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <ViewRolePage roleDetails={roleDetails.data} />
    </>
  );
};

export default page;
