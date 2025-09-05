import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Employee Activities",
      href: "/admin/reports/employee-activities",
    },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      sdfasdf
    </div>
  );
};

export default page;
