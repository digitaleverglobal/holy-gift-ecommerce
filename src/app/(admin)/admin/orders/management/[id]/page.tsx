import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { OrderDetailsPage } from "@/features/admin/order-details/components/OrderDetailsPage";
import {
  fetchAllDropdownData,
  DropdownData,
} from "@/features/admin/order-details/lib";
import React from "react";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;

  // Fetch dropdown data server-side using individual fetch functions
  const dropdownData: DropdownData = await fetchAllDropdownData();

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Orders", href: "/admin/orders/management" },
    { label: "Order Details", href: "" },
  ];

  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <OrderDetailsPage orderId={id} dropdownData={dropdownData} />
    </div>
  );
};

export default page;
