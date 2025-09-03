import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditGatewayForm from "@/features/admin/gateway/components/EditGatewayForm";
import { getGatewayById } from "@/features/admin/gateway/lib/getGateway";
import React from "react";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
    { label: "Edit", href: "" },
  ];

  const { id } = await params; // You can use the id parameter as needed
  let gatewayData;
  try {
    const res = await getGatewayById(id);
    gatewayData = res?.data;
  } catch (error) {
    gatewayData = {};
  }
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <EditGatewayForm gateway={gatewayData} />
    </div>
  );
};

export default page;
