import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ConfigureGatewayForm from "@/features/admin/gateway/components/ConfigureGatewayForm";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
    { label: "Create", href: "" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <ConfigureGatewayForm />
    </div>
  );
};

export default page;
