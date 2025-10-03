import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import EmployeesListPageSkeleton from "@/features/admin/employees/components/EmployeeListPageSkeleton";
import EmployesslistPage from "@/features/admin/employees/components/EmployeesListPage";
import getAdmins from "@/features/admin/employees/lib/getEmployee";
import getRoles from "@/features/admin/employees/lib/getRoles";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const page = async ({ searchParams }: PageProps) => {
  const params = await searchParams;
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
  ];

  try {
    const [adminsResponse, rolesResponse] = await Promise.all([
      getAdmins({
        page: Number(params.page) || 1,
        limit: Number(params.limit) || 10,
        sort: (params.sort as string) || "createdAt",
        order: (params.order as "asc" | "desc") || "desc",
        search: params.search as string,
        role: params.role as string,
        status: params.status as string,
      }),
      getRoles(),
    ]);

    // Debug log to see the structure
    console.log("Roles Response:", rolesResponse);

    // Extract roles data with proper fallbacks
    const rolesData = rolesResponse?.success
      ? rolesResponse.data?.roles || rolesResponse.data || []
      : [];

    console.log("Processed Roles Data:", rolesData);

    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.ADMIN.MANAGE}
          loader={<EmployeesListPageSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <EmployesslistPage
            adminsData={adminsResponse.data}
            rolesData={Array.isArray(rolesData) ? rolesData : []}
          />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    console.error("Error fetching admins:", error);
    return (
      <div className="p-4">
        <div className="text-center text-red-500">
          <h2 className="text-xl font-semibold mb-2">Error Loading Admins</h2>
          <p>Failed to load admin data. Please try again later.</p>
        </div>
      </div>
    );
  }
};

export default page;
