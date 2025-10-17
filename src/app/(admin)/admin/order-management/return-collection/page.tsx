import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Return Collection",
      href: "",
    },
  ];

  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
    </div>
  );
};

export default page;
