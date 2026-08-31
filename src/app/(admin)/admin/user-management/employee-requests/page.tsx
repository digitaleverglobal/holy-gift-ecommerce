import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import EmployeeRequestsListPage from "@/features/admin/employee-requests/components/EmployeeRequestsListPage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";
import React from "react";

export const dynamic = "force-dynamic";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; limit?: string; search?: string; status?: string }>;
}) => {
  const params = await searchParams;
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "User Management", href: "/admin/user-management/admins" },
    {
      label: "Employee Requests",
      href: "/admin/user-management/employee-requests",
    },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  // Parse query parameters
  const currentPage = parseInt(params.page || "1");
  const limit = parseInt(params.limit || "10");
  const search = params.search || "";
  const status = params.status || "";

  // Build filter query
  const filterQuery: any = {};

  if (search) {
    filterQuery.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  if (status && status !== "all") {
    filterQuery.status = status;
  }

  // Fetch data
  await connectToDatabase();

  const skip = (currentPage - 1) * limit;

  const [requests, total] = await Promise.all([
    EmployeeRequestModel.find(filterQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    EmployeeRequestModel.countDocuments(filterQuery),
  ]);

  const initialData = {
    requests: JSON.parse(JSON.stringify(requests)),
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: currentPage < Math.ceil(total / limit),
      hasPrev: currentPage > 1,
    },
  };

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.EMPLOYEE_REQUEST.VIEW}>
        <Breadcrumbs items={breadcrumbsItems} />
        <EmployeeRequestsListPage initialData={initialData} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
