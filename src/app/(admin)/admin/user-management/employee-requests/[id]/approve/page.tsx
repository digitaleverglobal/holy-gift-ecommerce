import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import ApproveRequestPage from "@/features/admin/employee-requests/components/ApproveRequestPage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import React from "react";

export const dynamic = "force-dynamic";

const page = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    {
      label: "Employee Requests",
      href: "/admin/user-management/employee-requests",
    },
    {
      label: "Review Application",
      href: `/admin/user-management/employee-requests/${id}/approve`,
    },
  ];

  await connectToDatabase();

  // Fetch request and roles
  const [request, roles] = await Promise.all([
    EmployeeRequestModel.findById(id).lean(),
    RoleModel.find({ status: "active" }).lean(),
  ]);

  if (!request) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600">Request not found</p>
      </div>
    );
  }

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.EMPLOYEE_REQUEST.APPROVE}>
        <Breadcrumbs items={breadcrumbsItems} />
        <ApproveRequestPage
          requestId={id}
          initialRequest={JSON.parse(JSON.stringify(request))}
          roles={JSON.parse(JSON.stringify(roles))}
        />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
