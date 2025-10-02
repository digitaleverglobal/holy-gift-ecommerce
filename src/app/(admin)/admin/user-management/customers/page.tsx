// export default page;
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CustomerPage from "@/features/admin/customers/components/customer-page";
import CustomersPageSkeleton from "@/features/admin/customers/components/CustomersPageSkeleton";
import {
  getCustomers,
  getCustomerTagsServer,
} from "@/features/admin/customers/lib/api/getCustomersServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  try {
    const [customersResponse, customerTagsResponse] = await Promise.all([
      getCustomers({
        page: Number(params.page) || 1,
        limit: Number(params.limit) || 10,
        sort: (params.sort as string) || "createdAt",
        order: (params.order as "asc" | "desc") || "desc",
        search: params.search as string,
        phone: params.phone as string,
        created_start_date: params.created_start_date as string,
        created_end_date: params.created_end_date as string,
        last_order_start_date: params.last_order_start_date as string,
        last_order_end_date: params.last_order_end_date as string,
        min_orders: Number(params.min_orders) || undefined,
        max_orders: Number(params.max_orders) || undefined,
        order_statuses: params.order_statuses as string,
        product: params.product as string,
        courier_success_rate: (params.courier_success_rate as string) || "all",
        customer_type: (params.customer_type as string) || "all",
        tag: params.tag as string,
        level: params.level as string,
        district: params.district as string,
        min_order_amount: Number(params.min_order_amount) || undefined,
        max_order_amount: Number(params.max_order_amount) || undefined,
      }),
      getCustomerTagsServer(),
    ]);

    if (!customersResponse.success) {
      return (
        <div className="p-4">
          <div className="text-center text-red-500">
            <h2 className="text-xl font-semibold mb-2">
              Error Loading Customers
            </h2>
            <p>Failed to load customer data</p>
          </div>
        </div>
      );
    }

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "User Management", href: "/admin/user-management" },
      { label: "Customers", href: "/admin/user-management/customers" },
    ];
    console.log("customerTagsResponse", customerTagsResponse);
    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.CUSTOMER.VIEW}
          loader={<CustomersPageSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <CustomerPage
            customersData={customersResponse.data}
            customerTags={
              customerTagsResponse.success ? customerTagsResponse.data : []
            }
          />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    console.error("Error fetching customers:", error);
    return (
      <div className="p-4">
        <div className="text-center text-red-500">
          <h2 className="text-xl font-semibold mb-2">
            Error Loading Customers
          </h2>
          <p>Failed to load customer data. Please try again later.</p>
        </div>
      </div>
    );
  }
}
