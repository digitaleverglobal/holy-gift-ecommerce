import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import GatewayPage from "@/features/admin/gateway/components/GatewayPage";
import React from "react";

export type IGateway = {
  _id: string;
  title: string;
  status: string;
  description: string;
  type: string;
};

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
  ];
  const gatewayData: IGateway[] = [
    {
      _id: "1",
      title: "Stripe",
      status: "Active",
      description: "Stripe payment gateway",
      type: "stripe",
    },
    {
      _id: "2",
      title: "PayPal",
      status: "Inactive",
      description: "PayPal payment gateway",
      type: "paypal",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <GatewayPage data={gatewayData} />
    </div>
  );
};

export default page;
