import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import WhiteListedComponents from "@/features/admin/order-management/whitelisted-customer/components/WhiteListedComponents";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getSiteSettings } from "@/lib/site-settings/server";
import { Metadata } from "next";
import React from "react";

export async function generateMetadata(): Promise<Metadata> {
  const { siteName } = await getSiteSettings();
  return {
    title: `Whitelisted Customers | ${siteName}`,
    description: `${siteName} - Your One-Stop Shop for All Your Needs`,
  };
}

interface WhitelistedCustomerPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    searchTerm?: string;
  }>;
}

const WhitelistedCustomerPage = async ({
  searchParams,
}: WhitelistedCustomerPageProps) => {
  const resolvedSearchParams = await searchParams;

  // Connect to database
  await connectToDatabase();

  const page = parseInt(resolvedSearchParams.page || "1");
  const limit = parseInt(resolvedSearchParams.limit || "10");
  const searchTerm = resolvedSearchParams.searchTerm || "";
  const skip = (page - 1) * limit;

  // Build search filter with proper escaping
  const searchFilter = searchTerm
    ? {
        $or: [
          {
            email: {
              $regex: searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
              $options: "i",
            },
          },
          {
            name: {
              $regex: searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
              $options: "i",
            },
          },
          {
            phone: {
              $regex: searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
              $options: "i",
            },
          },
        ],
      }
    : {};

  // Fetch whitelisted customers with search filter
  const [customers, totalCount] = await Promise.all([
    CustomerModel.find({
      $and: [{ "block_info.status": "whitelisted" }, searchFilter],
    })
      .sort({ "block_info.blocked_at": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    CustomerModel.countDocuments({
      $and: [{ "block_info.status": "whitelisted" }, searchFilter],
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
  const whitelistedCustomers = JSON.parse(
    JSON.stringify(customers)
  ) as ICustomerDoc[];

  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.ORDER.WHITE_LIST_CUSTOMER_VIEW}
    >
      <WhiteListedComponents
        whitelistedCustomers={whitelistedCustomers}
        pagination={pagination}
        currentPage={page}
      />
    </StrictUserPermissionsWrapper>
  );
};

export default WhitelistedCustomerPage;
