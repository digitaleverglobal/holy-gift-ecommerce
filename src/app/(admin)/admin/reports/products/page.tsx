import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Reports", href: "/admin/reports" },
    {
      label: "Products Report",
      href: "/admin/reports/products",
    },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      component load without initial data here
    </>
  );
};

export default page;
