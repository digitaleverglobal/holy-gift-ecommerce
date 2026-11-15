import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import BlockedCustomersComponent from "@/features/admin/order-management/order-limiter/components/OrderLimiterComponent";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getSiteSettings } from "@/lib/site-settings/server";
import { Metadata } from "next";
import React from "react";

export async function generateMetadata(): Promise<Metadata> {
  const { siteName } = await getSiteSettings();
  return {
    title: `Order Limiter | ${siteName}`,
    description: `${siteName} - Your One-Stop Shop for All Your Needs`,
  };
}

interface OrderLimiterPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    searchTerm?: string; // Add searchTerm
    blockStatus?: string; // Add searchTerm
  }>;
}

const BlockedCustomerPage = async ({ searchParams }: OrderLimiterPageProps) => {
  const resolvedSearchParams = await searchParams;
  // Connect to database
  await connectToDatabase();

  const page = parseInt(resolvedSearchParams.page || "1");
  const limit = parseInt(resolvedSearchParams.limit || "10");
  const searchTerm = resolvedSearchParams.searchTerm || ""; // Get search term
  const skip = (page - 1) * limit;
  const blockStatus = resolvedSearchParams.blockStatus || "";
  const blockStatusFilter = blockStatus
    ? { "block_info.status": blockStatus }
    : {
        $or: [
          { status: "blocked" },
          {
            "block_info.status": {
              $in: ["auto_blocked", "manually_blocked", "permanent"],
            },
          },
        ],
      };
  // Build search filter
  const searchFilter = searchTerm
    ? {
        $or: [
          { email: { $regex: searchTerm, $options: "i" } },
          { name: { $regex: searchTerm, $options: "i" } },
          { phone: { $regex: searchTerm, $options: "i" } },
        ],
      }
    : {};

  // Fetch blocked customers with search filter
  const [customers, totalCount] = await Promise.all([
    CustomerModel.find({
      $and: [blockStatusFilter, searchFilter],
    })
      .sort({ "block_info.blocked_at": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    CustomerModel.countDocuments({
      $and: [
        {
          $or: [
            { status: "blocked" },
            {
              "block_info.status": {
                $in: ["auto_blocked", "manually_blocked", "permanent"],
              },
            },
          ],
        },
        searchFilter,
      ],
    }),
  ]);
  const totalPages = Math.ceil(totalCount / limit);

  const pagination = {
    page,
    limit,
    total: totalCount,
    totalPages,
  };

  // Convert to the expected type
  const blockedCustomers = JSON.parse(
    JSON.stringify(customers)
  ) as ICustomerDoc[];
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Blocked Customers", href: "" },
  ];
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.ORDER.BLOCK_CUSTOMER_VIEW}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <BlockedCustomersComponent
        blockedCustomers={blockedCustomers}
        pagination={pagination}
        currentPage={page}
      />
    </StrictUserPermissionsWrapper>
  );
};

export default BlockedCustomerPage;
