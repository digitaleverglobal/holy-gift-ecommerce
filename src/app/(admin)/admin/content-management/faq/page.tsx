import React from "react";
import { FAQManagement } from "@/features/admin/faq/components/FAQManagement";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";

const FAQPage = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "FAQ ",
      href: "/admin/content-management/faq",
    },
  ];
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <FAQManagement />
    </>
  );
};

export default FAQPage;
