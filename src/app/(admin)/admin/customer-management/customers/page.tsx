// export default page;
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CustomerPage from "@/features/admin/customers/components/customer-page";
import {
  getCustomers,
  getCustomerTagsServer,
} from "@/features/admin/customers/lib/api/getCustomersServer";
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
    const numericParam = (value: string | string[] | undefined) => {
      if (typeof value !== "string" || value === "") return undefined;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    };
    const [customersResponse, customerTagsResponse] = await Promise.all([
      getCustomers({
        page: Number(params.page) || 1,
        limit: Number(params.limit) || 10,
        sort: (params.sort as string) || "createdAt",
        order: (params.order as "asc" | "desc") || "desc",
        search: params.search as string, // Now searches both name and phone
        created_start_date: params.created_start_date as string,
        created_end_date: params.created_end_date as string,
        last_order_start_date: params.last_order_start_date as string,
        last_order_end_date: params.last_order_end_date as string,
        min_orders: numericParam(params.min_orders),
        max_orders: numericParam(params.max_orders),
        order_statuses: params.order_statuses as string,
        product: params.product as string,
        courier_success_rate: (params.courier_success_rate as string) || "all",
        customer_type: (params.customer_type as string) || "all",
        tag: params.tag as string,
        level: params.level as string,
        district: params.district as string,
        min_order_amount: numericParam(params.min_order_amount),
        max_order_amount: numericParam(params.max_order_amount),
        status_counts: params.status_counts as string,
        product_ids: params.product_ids as string,
        product_match: params.product_match as "any" | "all" | "none",
        min_courier_orders: numericParam(params.min_courier_orders),
        max_courier_orders: numericParam(params.max_courier_orders),
        min_success_rate: numericParam(params.min_success_rate),
        max_success_rate: numericParam(params.max_success_rate),
        min_average_order_value: numericParam(params.min_average_order_value),
        max_average_order_value: numericParam(params.max_average_order_value),
        first_order_start_date: params.first_order_start_date as string,
        first_order_end_date: params.first_order_end_date as string,
        order_start_date: params.order_start_date as string,
        order_end_date: params.order_end_date as string,
        segment: params.segment as string,
        min_delivered_orders: numericParam(params.min_delivered_orders),
        max_delivered_orders: numericParam(params.max_delivered_orders),
        min_order_quantity: numericParam(params.min_order_quantity),
        max_order_quantity: numericParam(params.max_order_quantity),
        min_delivered_quantity: numericParam(params.min_delivered_quantity),
        max_delivered_quantity: numericParam(params.max_delivered_quantity),
        min_notes: numericParam(params.min_notes),
        max_notes: numericParam(params.max_notes),
        min_item_amount: numericParam(params.min_item_amount),
        max_item_amount: numericParam(params.max_item_amount),
        min_product_quantity: numericParam(params.min_product_quantity),
        order_status_filter: params.order_status_filter as string,
        order_status_exclude: params.order_status_exclude === "true",
        order_source_filter: params.order_source_filter as string,
        order_source_exclude: params.order_source_exclude === "true",
        previous_order_status: params.previous_order_status as string,
        employee_id: params.employee_id as string,
        order_district: params.order_district as string,
        area: params.area as string,
        product_category_id: params.product_category_id as string,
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
      { label: "Customers", href: "" },
    ];
    return (
      <>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.VIEW}>
          <Breadcrumbs items={breadcrumbsItems} />
          <CustomerPage
            customersData={customersResponse.data}
            customerTags={
              customerTagsResponse.success ? customerTagsResponse.data : []
            }
          />
        </StrictUserPermissionsWrapper>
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
